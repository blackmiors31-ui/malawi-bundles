(() => {
  const SUPABASE_URL = "https://tjiupqrgewhxihksfilv.supabase.co";
  const SUPABASE_KEY = "sb_publishable_1TSBBxPttiV3ab6XHHZEDg_Bq9fakhN";
  const host = document.querySelector("#catalogue .empty-state");
  if (!host) return;
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const money = value => new Intl.NumberFormat("en-MW", {maximumFractionDigits:2}).format(Number(value));
  function message(text, kind) {
    const box = document.getElementById("bundleOrderMessage");
    if (!box) return;
    box.textContent = text;
    box.className = "bundle-order-message " + (kind || "info");
    box.hidden = false;
  }
  function loadSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((resolve,reject) => {
      const script=document.createElement("script");
      script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload=resolve; script.onerror=reject; document.head.appendChild(script);
    });
  }
  async function start() {
    try {
      await loadSdk();
      const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
      const result=await client.from("bundle_catalog").select("id,provider,name,description,data_mb,voice_minutes,sms_count,price_mwk,validity_minutes").eq("active",true).order("price_mwk",{ascending:true});
      if(result.error) throw result.error;
      const items=result.data || [];
      if(!items.length) {
        host.innerHTML='<span class="empty-symbol">▤</span><b>No verified bundles are published yet</b><p>The secure catalogue is connected. TNM and Airtel products will appear when an authorised supplier catalogue and confirmed prices are added.</p>';
        return;
      }
      const panel=document.getElementById("catalogue");
      const list=document.createElement("div"); list.className="live-bundle-grid";
      list.innerHTML=items.map(item=>{
        const detail=[item.data_mb ? money(item.data_mb)+" MB" : "",item.voice_minutes ? money(item.voice_minutes)+" voice minutes" : "",item.sms_count ? money(item.sms_count)+" SMS" : ""].filter(Boolean).join(" · ");
        return '<article class="live-bundle-card"><span class="bundle-provider">'+escapeHtml(item.provider)+'</span><h4>'+escapeHtml(item.name)+'</h4><p>'+escapeHtml(item.description || detail || "Mobile bundle")+'</p><strong>MWK '+money(item.price_mwk)+'</strong><small>'+(item.validity_minutes ? money(item.validity_minutes)+" minutes validity" : "Validity confirmed by supplier")+'</small><button class="btn btn-red bundle-buy" type="button" data-bundle-id="'+escapeHtml(item.id)+'">Continue</button></article>';
      }).join("");
      host.replaceWith(list);
      const orderBox=document.createElement("div"); orderBox.className="bundle-order-box";
      orderBox.innerHTML='<h4>Complete your bundle order</h4><label for="bundleRecipient">Malawi mobile number</label><input id="bundleRecipient" type="tel" inputmode="tel" autocomplete="tel" placeholder="09XXXXXXXX or 08XXXXXXXX" maxlength="18"><p class="bundle-order-note">Sign in before creating an order. Creating an order does not charge you or deliver a bundle.</p><div id="bundleOrderMessage" class="bundle-order-message" hidden></div>';
      panel.appendChild(orderBox);
      let selectedBundle=null;
      list.addEventListener("click",async event=>{
        const button=event.target.closest(".bundle-buy"); if(!button) return;
        const session=await client.auth.getSession();
        if(!session.data.session){message("Please sign in using the account button above, then choose Continue again.","error");document.getElementById("accountBtn")?.click();return;}
        selectedBundle=button.dataset.bundleId;
        orderBox.scrollIntoView({behavior:"smooth",block:"center"});
        document.getElementById("bundleRecipient").focus();
        message("Bundle selected. Enter the recipient number and submit the unpaid order request.","info");
        if(!orderBox.querySelector(".bundle-submit")) {
          const submit=document.createElement("button");submit.type="button";submit.className="btn btn-red bundle-submit";submit.textContent="Create order request";orderBox.appendChild(submit);
        }
      });
      orderBox.addEventListener("click",async event=>{
        if(!event.target.closest(".bundle-submit")) return;
        if(!selectedBundle) return message("Select a bundle first.","error");
        const recipient=document.getElementById("bundleRecipient").value.trim();
        if(!recipient) return message("Enter the mobile number that should receive the bundle.","error");
        const session=await client.auth.getSession();
        if(!session.data.session) return message("Your session has expired. Please sign in again.","error");
        const submit=orderBox.querySelector(".bundle-submit");submit.disabled=true;submit.textContent="Creating request…";
        try {
          const response=await client.functions.invoke("create-service-order",{body:{bundle_id:selectedBundle,recipient_msisdn:recipient,idempotency_key:crypto.randomUUID()}});
          if(response.error) throw response.error;
          message("Order request "+response.data.order.id+" created. Status: "+response.data.order.status+". No payment was taken and no bundle was delivered.","success");
        } catch(err) { message(err.message || "The order request could not be created. Please try again.","error"); }
        finally { submit.disabled=false;submit.textContent="Create order request"; }
      });
    } catch(err) {
      console.error("Bundle catalogue error:",err);
      host.innerHTML='<span class="empty-symbol">!</span><b>Catalogue temporarily unavailable</b><p>Please refresh the page. No payment has been taken.</p>';
    }
  }
  start();
})();