(() => {
  const URL = "https://tjiupqrgewhxihksfilv.supabase.co";
  const KEY = "sb_publishable_1TSBBxPttiV3ab6XHHZEDg_Bq9fakhN";
  const layout = document.querySelector(".admin-layout");
  if (!layout) return;
  layout.style.visibility = "hidden";

  const style = document.createElement("style");
  style.textContent = `
    .admin-auth-screen{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:22px;background:#090909;color:#fff;font-family:inherit}
    .admin-auth-card{width:min(100%,440px);padding:30px;border:1px solid #333;border-radius:18px;background:#151515;box-shadow:0 24px 80px #0009}
    .admin-auth-card h1{margin:8px 0 10px;font-size:28px}.admin-auth-card p{color:#aaa;line-height:1.55}
    .admin-auth-card label{display:block;margin:16px 0 7px;color:#ddd}
    .admin-auth-card input{width:100%;box-sizing:border-box;padding:13px;border:1px solid #444;border-radius:8px;background:#090909;color:#fff;font:inherit}
    .admin-auth-card button{width:100%;margin-top:18px;padding:13px;border:0;border-radius:8px;background:#e5252a;color:#fff;font-weight:800;font-size:15px}
    .admin-auth-error{margin-top:14px;padding:12px;border-radius:8px;background:#421b1b;color:#ffdada}
    .admin-auth-brand{color:#ff4545;font-weight:900;letter-spacing:.12em;font-size:12px}
    .admin-signout{margin-left:12px;padding:10px 14px;border:1px solid #444;border-radius:8px;background:#171717;color:#fff}
    .admin-role-label{display:inline-block;margin-left:12px;padding:6px 10px;border-radius:20px;background:#203927;color:#d5ffdc;font-size:11px;text-transform:uppercase}
    .catalogue-editor{margin:18px 0;padding:20px;border:1px solid #3a3a3a;border-radius:12px;background:#111}.catalogue-editor h3{margin:0 0 8px}.catalogue-editor p{color:#aaa;line-height:1.5}.catalogue-draft-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.catalogue-draft-form label{display:grid;gap:6px;color:#ddd;font-size:13px}.catalogue-draft-form input,.catalogue-draft-form select{width:100%;box-sizing:border-box;padding:11px;border:1px solid #444;border-radius:7px;background:#090909;color:#fff}.catalogue-draft-form .wide{grid-column:1/-1}.catalogue-draft-form button{justify-self:start}.catalogue-draft-form [role=status]{align-self:center;color:#b9e8c1;font-size:13px}
    .bulk-catalogue{margin:18px 0;padding:18px;border:1px dashed #555;border-radius:10px;background:#181818}.bulk-catalogue p{color:#aaa;line-height:1.5}.bulk-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.file-pick{display:inline-flex;align-items:center;padding:10px 14px;border:1px solid #555;border-radius:8px;cursor:pointer;color:#fff}.file-pick input{max-width:220px;margin-left:8px;color:#ccc}.bulk-catalogue [role=status]{color:#b9e8c1;font-size:13px}
  `;
  document.head.appendChild(style);

  const screen=document.createElement("div");
  screen.className="admin-auth-screen";
  screen.innerHTML='<section class="admin-auth-card"><div class="admin-auth-brand">MALAWI BUNDLES · SECURE ADMIN</div><h1 id="adminAuthTitle">Administrator sign in</h1><p id="adminAuthIntro">Use your approved staff account. Customer accounts do not automatically have administrator access.</p><form id="adminLogin"><label>Email address</label><input name="email" type="email" autocomplete="username" required><label>Password</label><input name="password" type="password" autocomplete="current-password" required><button type="submit">Sign in securely</button></form><button type="button" id="adminForgot" style="margin-top:12px;background:transparent;border:0;color:#ff7777;text-decoration:underline;cursor:pointer">Forgot password?</button><div id="adminAuthError" class="admin-auth-error" hidden></div></section>';
  document.body.appendChild(screen);

  function loadSdk(){
    if(window.supabase?.createClient)return Promise.resolve();
    return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";s.onload=resolve;s.onerror=reject;document.head.appendChild(s);});
  }
  function error(text){const el=document.getElementById("adminAuthError");el.textContent=text;el.hidden=false;}
  function labelRole(role){return String(role||"").replaceAll("_"," ");}
  async function enter(client,user,role){
    screen.remove();layout.style.visibility="visible";
    const heading=document.querySelector(".page-head > div");
    if(heading){const badge=document.createElement("span");badge.className="admin-role-label";badge.textContent=labelRole(role);heading.appendChild(badge);}
    const head=document.querySelector(".page-head");
    if(head){const btn=document.createElement("button");btn.className="admin-signout";btn.textContent="Sign out";btn.addEventListener("click",async()=>{await client.auth.signOut();location.reload();});head.appendChild(btn);}
    await refreshCounts(client,role);
    initCatalogueDraftForm(client,role);
    initCatalogueCsvImport(client,role);
    await loadAdvertisingOrders(client,role);
  }
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const when=v=>v?new Date(v).toLocaleString("en-MW",{dateStyle:"medium",timeStyle:"short"}):"—";
  const mwk=v=>"MWK "+new Intl.NumberFormat("en-MW",{maximumFractionDigits:0}).format(Number(v||0));
  const masked=v=>{const s=String(v||"");return s.length>5?s.slice(0,3)+"••••"+s.slice(-2):s||"—";};
  function renderTable(id,headers,rows,empty){
    const el=document.getElementById(id);if(!el)return;
    el.innerHTML=rows.length?'<table class="admin-data-table"><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join("")+'</tr>').join("")+'</tbody></table>':'<div class="empty">'+esc(empty)+'</div>';
  }
  async function rows(client,table,columns,order="created_at"){
    const r=await client.from(table).select(columns).order(order,{ascending:false}).limit(50);
    if(r.error)throw r.error;return r.data||[];
  }
  async function refreshCounts(client,role){
    const canCustomers=["super_admin","support_admin","technical_admin"].includes(role);
    const canOrders=["super_admin","bundle_manager","support_admin","finance_admin","technical_admin"].includes(role);
    const canPayments=["super_admin","finance_admin"].includes(role);
    const canSupport=["super_admin","support_admin"].includes(role);
    const stats=document.querySelectorAll(".stats article strong");
    const tasks=await Promise.all([
      canCustomers?client.from("profiles").select("*",{count:"exact",head:true}):Promise.resolve({count:null}),
      canOrders?client.from("bundle_orders").select("*",{count:"exact",head:true}).eq("status","fulfilled"):Promise.resolve({count:null}),
      canPayments?client.from("payment_transactions").select("amount_mwk,status,verified_at").not("verified_at","is",null).limit(500):Promise.resolve({data:null}),
      canOrders?client.from("bundle_orders").select("*",{count:"exact",head:true}).in("status",["pending","awaiting_payment","processing"]):Promise.resolve({count:null})
    ]);
    if(tasks[0].error||tasks[1].error||tasks[2].error||tasks[3].error)throw (tasks.find(x=>x.error).error);
    if(stats[0]&&tasks[0].count!==null)stats[0].textContent=String(tasks[0].count||0);
    if(stats[1]&&tasks[1].count!==null)stats[1].textContent=String(tasks[1].count||0);
    if(stats[3]&&tasks[3].count!==null)stats[3].textContent=String(tasks[3].count||0);
    const payments=tasks[2].data||[];
    const paid=payments.filter(p=>["paid","succeeded","completed","successful"].includes(String(p.status).toLowerCase()));
    if(stats[2])stats[2].textContent=tasks[2].data===null?"Restricted":mwk(paid.reduce((n,p)=>n+Number(p.amount_mwk||0),0));
    const status=document.getElementById("dataStatus");if(status)status.textContent="Live data · "+new Date().toLocaleTimeString();
    if(canCustomers){
      const data=await rows(client,"profiles","display_name,user_id,created_at");
      renderTable("customersTable",["Customer","Account reference","Registered"],data.map(x=>[esc(x.display_name||"Customer"),'<span class="admin-data-muted">'+esc(String(x.user_id).slice(0,8))+'…</span>',esc(when(x.created_at))]),"No customer accounts have registered.");
    }else renderTable("customersTable",["Access"],[["Customer records restricted for this staff role."]],"");
    const bundles=await rows(client,"bundle_catalog","provider,name,price_mwk,active,validity_minutes");
    renderTable("bundlesTable",["Network","Bundle","Price","Validity","Status"],bundles.map(x=>[esc(x.provider),esc(x.name),esc(mwk(x.price_mwk)),esc(x.validity_minutes?x.validity_minutes+" min":"Supplier-defined"),'<span class="admin-status">'+(x.active?"Active":"Inactive")+'</span>']),"No supplier-verified bundles have been published.");
    if(canOrders){
      const data=await rows(client,"bundle_orders","id,provider,recipient_msisdn,amount_mwk,status,created_at");
      renderTable("ordersTable",["Order","Network","Recipient","Amount","Status","Created"],data.map(x=>['<span class="admin-data-muted">'+esc(String(x.id).slice(0,8))+'…</span>',esc(x.provider),esc(masked(x.recipient_msisdn)),esc(mwk(x.amount_mwk)),'<span class="admin-status">'+esc(x.status)+'</span>',esc(when(x.created_at))]),"No bundle order requests have been created.");
    }else renderTable("ordersTable",["Access"],[["Order records restricted for this staff role."]],"");
    if(canPayments){
      renderTable("paymentsTable",["Payment status","Amount","Verified"],payments.map(x=>[esc(x.status),esc(mwk(x.amount_mwk)),esc(when(x.verified_at))]),"No verified payment records are recorded.");
    }else renderTable("paymentsTable",["Access"],[["Financial records restricted for this staff role."]],"");
    if(canSupport){
      const data=await rows(client,"support_tickets","id,subject,status,priority,created_at");
      renderTable("supportTable",["Ticket","Subject","Priority","Status","Created"],data.map(x=>['<span class="admin-data-muted">'+esc(String(x.id).slice(0,8))+'…</span>',esc(x.subject),esc(x.priority),'<span class="admin-status">'+esc(x.status)+'</span>',esc(when(x.created_at))]),"No support tickets have been submitted.");
    }else renderTable("supportTable",["Access"],[["Support requests restricted for this staff role."]],"");
  }
  function initCatalogueCsvImport(client,role){
    const file=document.getElementById("catalogueCsvFile"),button=document.getElementById("importCatalogueCsv"),status=document.getElementById("catalogueCsvStatus");
    if(!file||!button||!status||!["super_admin","bundle_manager"].includes(role))return;
    button.addEventListener("click",async()=>{
      const selected=file.files&&file.files[0];if(!selected){status.textContent="Choose a CSV file first.";return;}
      if(selected.size>1048576){status.textContent="CSV must be smaller than 1 MB.";return;}
      button.disabled=true;button.textContent="Importing…";
      try{
        const lines=(await selected.text()).replace(/^\uFEFF/,"").split(/\r?\n/).filter(x=>x.trim());
        if(lines.length<2)throw Error("CSV needs a header and at least one data row.");
        const headers=lines.shift().split(",").map(x=>x.trim().toLowerCase());
        const required=["provider","name","supplier_sku","price_mwk","validity_minutes"];
        const missing=required.filter(x=>!headers.includes(x));if(missing.length)throw Error("Missing columns: "+missing.join(", "));
        if(lines.length>100)throw Error("Import a maximum of 100 rows at a time.");
        let saved=0;const failed=[];
        for(let i=0;i<lines.length;i++){
          const cells=lines[i].split(","),row={};headers.forEach((key,n)=>row[key]=(cells[n]||"").trim());
          if(required.some(key=>!row[key])){failed.push("row "+(i+2)+": required value missing");continue;}
          row.provider=row.provider.toUpperCase();if(!["TNM","AIRTEL"].includes(row.provider)){failed.push("row "+(i+2)+": invalid provider");continue;}
          const nums=["price_mwk","validity_minutes","data_mb","voice_minutes","sms_count"];
          if(nums.some(key=>row[key]&&!/^\d+(\.\d+)?$/.test(row[key]))){failed.push("row "+(i+2)+": invalid number");continue;}
          const payload={action:"create_draft",provider:row.provider,name:row.name,supplier_sku:row.supplier_sku,price_mwk:row.price_mwk,validity_minutes:row.validity_minutes,data_mb:row.data_mb||"0",voice_minutes:row.voice_minutes||"0",sms_count:row.sms_count||"0",description:row.description||""};
          try{const result=await client.functions.invoke("manage-bundle-catalogue",{body:payload});if(result.error)throw result.error;saved++;}
          catch(e){failed.push("row "+(i+2)+": "+(e.message||"save failed"));}
          status.textContent="Processed "+(i+1)+" of "+lines.length+" rows…";
        }
        status.textContent="Saved "+saved+" inactive drafts. "+failed.length+" failed. "+failed.slice(0,6).join("; ");
        if(saved)await refreshCounts(client,role);
      }catch(e){status.textContent=e.message||"CSV import failed.";}
      finally{button.disabled=false;button.textContent="Import CSV drafts";}
    });
  }
  async function loadAdvertisingOrders(client,role){
    const host=document.getElementById("advertisingOrdersTable");if(!host)return;
    const canFinance=["super_admin","finance_admin"].includes(role);
    const canMarketing=["super_admin","marketing_admin"].includes(role);
    if(!canFinance&&!canMarketing){host.innerHTML='<div class="empty">Advertising applications are restricted to authorised staff.</div>';return;}
    const result=await client.from("advertising_orders")
      .select("id,business_name,contact_email,contact_phone,payment_method,payment_reference,payment_verified_at,creative_url,creative_path,status,starts_at,ends_at,created_at,advertising_packages(name,price_mwk,duration_days)")
      .order("created_at",{ascending:false}).limit(100);
    if(result.error){host.textContent="Could not load advertising applications: "+result.error.message;return;}
    const data=result.data||[];
    if(!data.length){host.innerHTML='<div class="empty">No advertising applications have been submitted yet.</div>';return;}
    const prepared=await Promise.all(data.map(async x=>{
      let preview=x.creative_url||"";
      if(x.creative_path){
        const signed=await client.storage.from("ad-creatives-review").createSignedUrl(x.creative_path,3600);
        if(!signed.error)preview=signed.data?.signedUrl||preview;
      }
      return {...x,preview};
    }));
    const statuses=["pending","awaiting_payment","paid","approved","running","completed","rejected","cancelled"];
    const dateVal=v=>v?new Date(v).toISOString().slice(0,16):"";
    host.innerHTML='<table class="admin-data-table"><thead><tr><th>Business / contact</th><th>Banner</th><th>Package</th><th>Payment</th><th>Status</th><th>Staff actions</th></tr></thead><tbody>'+prepared.map(x=>{
      const pkg=x.advertising_packages||{};
      let actions="";
      if(canFinance){
        actions+=x.payment_verified_at
          ? '<div><b>Verified</b><br><small>'+esc(when(x.payment_verified_at))+'</small><br><small>Ref: '+esc(x.payment_reference||"—")+'</small></div>'
          : '<div style="display:grid;gap:6px"><label>Receipt / transaction reference<input type="text" maxlength="120" data-payment-ref="'+esc(x.id)+'" placeholder="Enter receipt reference"></label><button type="button" data-verify-ad="'+esc(x.id)+'">Verify payment</button><small data-payment-msg="'+esc(x.id)+'"></small></div>';
      }
      if(canMarketing){
        actions+='<div style="display:grid;gap:7px;min-width:220px"><label>Campaign status<select data-status="'+esc(x.id)+'">'+statuses.map(s=>'<option value="'+s+'" '+(x.status===s?"selected":"")+' '+((s==="paid"||s==="pending")?"disabled":"")+'>'+s.replaceAll("_"," ")+'</option>').join("")+'</select></label><div style="display:flex;gap:6px"><label>Start<input style="width:100%" type="datetime-local" data-start="'+esc(x.id)+'" value="'+dateVal(x.starts_at)+'"></label><label>End<input style="width:100%" type="datetime-local" data-end="'+esc(x.id)+'" value="'+dateVal(x.ends_at)+'"></label></div><button type="button" data-save-ad="'+esc(x.id)+'">Save campaign update</button><small data-ad-msg="'+esc(x.id)+'"></small></div>';
      }
      return '<tr><td><b>'+esc(x.business_name)+'</b><br>'+esc(x.contact_email||"No email")+'<br>'+esc(x.contact_phone||"No phone")+'<br><small>'+esc(when(x.created_at))+'</small></td><td>'+(x.preview?'<a href="'+esc(x.preview)+'" target="_blank" rel="noopener noreferrer">View banner creative</a>':'Not uploaded')+'</td><td>'+esc(pkg.name||"Package")+'<br>'+esc(mwk(pkg.price_mwk))+' / '+esc(pkg.duration_days||"—")+' days</td><td>'+esc(x.payment_method||"Not selected")+'</td><td><span class="admin-status">'+esc(x.status)+'</span></td><td><div style="display:grid;gap:12px">'+actions+'</div></td></tr>';
    }).join("")+'</tbody></table><p class="admin-data-muted" style="margin-top:10px">Finance staff verify the actual receipt first. Marketing staff can approve or schedule a campaign only after payment is verified.</p>';
    host.querySelectorAll("[data-verify-ad]").forEach(button=>button.addEventListener("click",async()=>{
      const id=button.dataset.verifyAd;
      const msg=host.querySelector('[data-payment-msg="'+id+'"]');
      const reference=host.querySelector('[data-payment-ref="'+id+'"]').value.trim();
      if(reference.length<3){msg.textContent="Enter the receipt or transaction reference.";return;}
      button.disabled=true;msg.textContent="Verifying…";
      try{
        const saved=await client.rpc("manage_advertising_order",{p_order_id:id,p_action:"verify_payment",p_payment_reference:reference});
        if(saved.error)throw saved.error;
        await loadAdvertisingOrders(client,role);
      }catch(e){msg.textContent=e.message||"Payment verification failed.";}
      finally{button.disabled=false;}
    }));
    host.querySelectorAll("[data-save-ad]").forEach(button=>button.addEventListener("click",async()=>{
      const id=button.dataset.saveAd,msg=host.querySelector('[data-ad-msg="'+id+'"]');
      const status=host.querySelector('[data-status="'+id+'"]').value;
      const start=host.querySelector('[data-start="'+id+'"]').value;
      const end=host.querySelector('[data-end="'+id+'"]').value;
      if(start&&end&&new Date(end)<=new Date(start)){msg.textContent="End must be after start.";return;}
      button.disabled=true;msg.textContent="Saving…";
      try{
        const saved=await client.rpc("manage_advertising_order",{
          p_order_id:id,p_action:"campaign_update",p_status:status,
          p_starts_at:start?new Date(start).toISOString():null,
          p_ends_at:end?new Date(end).toISOString():null
        });
        if(saved.error)throw saved.error;
        await loadAdvertisingOrders(client,role);
      }catch(e){msg.textContent=e.message||"Campaign update failed.";}
      finally{button.disabled=false;}
    }));
  }
  function initCatalogueDraftForm(client,role){
    const editor=document.getElementById("catalogueEditor");
    const form=document.getElementById("catalogueDraftForm");
    if(!editor||!form||!["super_admin","bundle_manager"].includes(role))return;
    editor.hidden=false;
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      const button=form.querySelector("button[type=submit]");
      const status=document.getElementById("catalogueDraftStatus");
      const values=new FormData(form);
      const payload={action:"create_draft"};
      for(const key of ["provider","name","supplier_sku","price_mwk","validity_minutes","data_mb","voice_minutes","sms_count","description"]){
        payload[key]=String(values.get(key)??"").trim();
      }
      button.disabled=true;button.textContent="Saving draft…";status.textContent="";
      try{
        const result=await client.functions.invoke("manage-bundle-catalogue",{body:payload});
        if(result.error)throw result.error;
        status.textContent=result.data?.message||"Draft saved inactive.";
        form.reset();
        await refreshCounts(client,role);
      }catch(err){status.textContent=err.message||"Could not save the draft.";}
      finally{button.disabled=false;button.textContent="Save inactive draft";}
    });
  }
  async function main(){
    await loadSdk();
    const client=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    const form=document.getElementById("adminLogin");
    const forgot=document.getElementById("adminForgot");
    const authTitle=document.getElementById("adminAuthTitle");
    const authIntro=document.getElementById("adminAuthIntro");
    let recoveringPassword=false;
    forgot.addEventListener("click",async()=>{
      const email=String(form.elements.email.value||"").trim().toLowerCase();
      if(!email){error("Enter your administrator email address first.");form.elements.email.focus();return;}
      forgot.disabled=true;forgot.textContent="Sending recovery email…";
      try{
        const result=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
        if(result.error)throw result.error;
        const box=document.getElementById("adminAuthError");box.hidden=false;box.style.background="#17351f";box.style.color="#d5ffdc";box.textContent="If this email belongs to an account, a password-reset link has been sent. Check your inbox and spam folder.";
      }catch(err){error(err.message||"Could not send the recovery email.");}
      finally{forgot.disabled=false;forgot.textContent="Forgot password?";}
    });
    client.auth.onAuthStateChange(async(event,session)=>{
      if(event==="PASSWORD_RECOVERY"&&session){
        recoveringPassword=true;
        authTitle.textContent="Choose a new password";
        authIntro.textContent="Create a new password for your account. Use at least 8 characters.";
        form.innerHTML='<label>New password</label><input name="newPassword" type="password" minlength="8" autocomplete="new-password" required><label>Confirm new password</label><input name="confirmPassword" type="password" minlength="8" autocomplete="new-password" required><button type="submit">Update password</button>';
        forgot.hidden=true;
        form.onsubmit=async ev=>{
          ev.preventDefault();
          const values=new FormData(form),p=String(values.get("newPassword")||""),c=String(values.get("confirmPassword")||"");
          if(p.length<8){error("Use at least 8 characters.");return;}
          if(p!==c){error("The passwords do not match.");return;}
          const button=form.querySelector("button");button.disabled=true;button.textContent="Updating…";
          try{
            const updated=await client.auth.updateUser({password:p});
            if(updated.error)throw updated.error;
            await client.auth.signOut();
            location.reload();
          }catch(err){error(err.message||"Password update failed.");button.disabled=false;button.textContent="Update password";}
        };
      }
    });
    const loginHandler=async event=>{
      if(recoveringPassword)return;
      event.preventDefault();
      const button=form.querySelector("button");button.disabled=true;button.textContent="Checking access…";
      const email=String(new FormData(form).get("email")||"").trim().toLowerCase();
      const password=String(new FormData(form).get("password")||"");
      try{
        const signed=await client.auth.signInWithPassword({email,password});
        if(signed.error)throw signed.error;
        const membership=await client.from("admin_memberships").select("role,active").eq("user_id",signed.data.user.id).maybeSingle();
        if(membership.error)throw membership.error;
        if(!membership.data||membership.data.active!==true){
          await client.auth.signOut();
          throw new Error("This account has not been approved as an administrator. Contact the platform owner.");
        }
        await enter(client,signed.data.user,membership.data.role);
      }catch(err){error(err.message||"Administrator sign-in failed.");button.disabled=false;button.textContent="Sign in securely";}
    };
    form.addEventListener("submit",loginHandler);
    const session=await client.auth.getSession();
    if(session.data.session){
      const membership=await client.from("admin_memberships").select("role,active").eq("user_id",session.data.session.user.id).maybeSingle();
      if(membership.data?.active===true){await enter(client,session.data.session.user,membership.data.role);return;}
      await client.auth.signOut();
    }
  }
  main().catch(err=>error(err.message||"Could not connect to the secure administrator service."));
})();