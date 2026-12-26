const SUPABASE_URL = "https://tjiupqrgewhxihksfilv.supabase.co";
const SUPABASE_KEY = "sb_publishable_1TSBBxPttiV3ab6XHHZEDg_Bq9fakhN";
const dialog = document.getElementById("accountDialog");
let db = null, ready = false, user = null;

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[char]));
const dateText = value => value ? new Date(value).toLocaleString("en-MW", {dateStyle:"medium", timeStyle:"short"}) : "—";
const moneyText = value => "MWK " + new Intl.NumberFormat("en-MW").format(Number(value || 0));

function loadSdk() {
  if (window.supabase?.createClient) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Account service could not load."));
    document.head.appendChild(script);
  });
}
function setNotice(message, kind = "info") {
  const element = document.getElementById("accountMessage");
  if (!element) return;
  element.textContent = message;
  element.className = "account-message " + kind;
  element.hidden = !message;
}
function updateAccountButtons() {
  ["accountBtn", "accountBtn2"].forEach(id => {
    const button = document.getElementById(id);
    if (button) button.textContent = user ? "My dashboard" : "Sign in";
  });
}
function renderShell(title, body) {
  dialog.innerHTML = `
    <div class="account-dialog-head">
      <div><p class="eyebrow">MALAWI BUNDLES · CUSTOMER AREA</p><h2>${esc(title)}</h2></div>
      <button class="account-close" type="button" aria-label="Close">×</button>
    </div>${body}`;
  dialog.querySelector(".account-close").addEventListener("click", () => dialog.close());
}
function renderAccountForm(mode = "signin") {
  renderShell("Account access", `
    <div class="account-tabs">
      <button type="button" data-mode="signin" class="${mode === "signin" ? "selected" : ""}">Sign in</button>
      <button type="button" data-mode="signup" class="${mode === "signup" ? "selected" : ""}">Create account</button>
    </div>
    <form id="accountForm" class="account-form">
      ${mode === "signup" ? '<label>Full name<input name="name" maxlength="80" autocomplete="name" required></label>' : ""}
      <label>Email address<input name="email" type="email" required autocomplete="email"></label>
      <label>Password<input name="password" type="password" required minlength="12" maxlength="128" autocomplete="${mode === "signup" ? "new-password" : "current-password"}"></label>
      ${mode === "signup" ? '<label>Confirm password<input name="confirm" type="password" required minlength="12" maxlength="128" autocomplete="new-password"></label>' : ""}
      <button class="account-primary" type="submit">${mode === "signup" ? "Create account" : "Sign in"}</button>
    </form>
    <button type="button" class="account-text-button" id="forgotPassword">Forgot password?</button>
    <div id="accountMessage" class="account-message" hidden></div>
    <p class="account-footnote">Your password is securely handled by Supabase Auth. Email verification and password recovery depend on the project's verified email delivery configuration.</p>
  `);
  dialog.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => renderAccountForm(button.dataset.mode)));
  dialog.querySelector("#accountForm").addEventListener("submit", handleAuthSubmit);
  dialog.querySelector("#forgotPassword").addEventListener("click", handlePasswordReset);
}
async function handleAuthSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const email = String(values.get("email") || "").trim().toLowerCase();
  const password = String(values.get("password") || "");
  const isSignup = Boolean(form.querySelector('[name="name"]'));
  const button = form.querySelector('[type="submit"]');
  if (isSignup && password !== String(values.get("confirm") || "")) {
    setNotice("Passwords do not match.", "error"); return;
  }
  button.disabled = true; button.textContent = "Please wait…";
  try {
    if (isSignup) {
      const fullName = String(values.get("name") || "").trim();
      if (fullName.length < 2) throw new Error("Enter your full name.");
      const result = await db.auth.signUp({
        email, password,
        options: { data: { display_name: fullName, full_name: fullName }, emailRedirectTo: location.href.split("#")[0] }
      });
      if (result.error) throw result.error;
      if (result.data.session && result.data.user) {
        user = result.data.user; updateAccountButtons(); await renderCustomerDashboard();
      } else {
        setNotice("Registration received. Check your email to verify your account before signing in.", "success");
      }
    } else {
      const result = await db.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      user = result.data.user; updateAccountButtons(); await renderCustomerDashboard();
    }
  } catch (error) {
    setNotice(error.message || "We could not complete the request.", "error");
  } finally {
    if (button.isConnected) { button.disabled = false; button.textContent = isSignup ? "Create account" : "Sign in"; }
  }
}
async function handlePasswordReset() {
  const email = dialog.querySelector('[name="email"]')?.value.trim();
  if (!email) { setNotice("Enter your email address first.", "error"); return; }
  const result = await db.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] });
  setNotice(result.error ? result.error.message : "If the account exists, a reset email will be sent. Check your inbox.", result.error ? "error" : "success");
}
async function readOwnRows(table, columns) {
  const result = await db.from(table).select(columns).order("created_at", {ascending:false}).limit(20);
  if (result.error) throw result.error;
  return result.data || [];
}
function renderTable(headers, rows, emptyMessage) {
  if (!rows.length) return '<p class="account-muted">' + esc(emptyMessage) + '</p>';
  return `<div class="account-table-wrap"><table class="account-table">
    <thead><tr>${headers.map(header => "<th>" + esc(header) + "</th>").join("")}</tr></thead>
    <tbody>${rows.map(row => "<tr>" + row.map(cell => "<td>" + cell + "</td>").join("") + "</tr>").join("")}</tbody>
  </table></div>`;
}
async function renderCustomerDashboard() {
  if (!user) return renderAccountForm();
  renderShell("Your dashboard", '<p class="account-muted">Loading your private account information…</p>');
  try {
    const results = await Promise.all([
      db.from("profiles").select("display_name,created_at").eq("user_id", user.id).maybeSingle(),
      readOwnRows("bundle_orders", "id,provider,recipient_msisdn,amount_mwk,status,created_at"),
      readOwnRows("customer_notifications", "id,title,body,category,read_at,created_at"),
      readOwnRows("saved_beneficiaries", "id,display_name,msisdn,bank_name,account_reference,created_at"),
      readOwnRows("loyalty_entries", "points_delta,reason,created_at"),
      readOwnRows("support_tickets", "id,subject,status,priority,created_at"),
      readOwnRows("payment_transactions", "id,provider,amount_mwk,status,created_at")
    ]);
    for (const result of results) if (result.error) throw result.error;
    const [profile, orders, notifications, beneficiaries, loyalty, tickets, payments] = results;
    const points = (loyalty.data || []).reduce((total, entry) => total + Number(entry.points_delta || 0), 0);
    const displayName = profile.data?.display_name || user.user_metadata?.display_name || user.email;
    const orderRows = orders.data.map(item => [
      "<small>" + esc(item.id.slice(0,8)) + "…</small>", esc(item.provider), esc(item.recipient_msisdn),
      esc(moneyText(item.amount_mwk)), '<span class="account-status">' + esc(item.status) + "</span>", esc(dateText(item.created_at)),
      item.status === "awaiting_payment" ? '<button class="account-inline-btn" data-pay-order="' + esc(item.id) + '">Pay securely</button>' : "—"
    ]);
    const paymentRows = payments.data.map(item => [esc(item.provider), esc(moneyText(item.amount_mwk)), esc(item.status), esc(dateText(item.created_at))]);
    const notificationRows = notifications.data.map(item => [
      esc(item.title + ": " + item.body), esc(dateText(item.created_at)),
      item.read_at ? "Read" : '<button class="account-inline-btn" data-read="' + esc(item.id) + '">Mark read</button>'
    ]);
    const beneficiaryRows = beneficiaries.data.map(item => [
      esc(item.display_name), esc(item.msisdn || item.account_reference || "—"), esc(item.bank_name || "—"),
      '<button class="account-inline-btn danger" data-delete-beneficiary="' + esc(item.id) + '">Remove</button>'
    ]);
    const ticketRows = tickets.data.map(item => [
      "<small>" + esc(item.id.slice(0,8)) + "…</small>", esc(item.subject), esc(item.status), esc(dateText(item.created_at))
    ]);
    renderShell("Welcome, " + displayName, `
      <p class="account-muted">${esc(user.email)} · Your private account</p>
      <div class="account-kpis">
        <div><small>LOYALTY POINTS</small><b>${points}</b></div>
        <div><small>BUNDLE ORDERS</small><b>${orders.data.length}</b></div>
        <div><small>UNREAD NOTIFICATIONS</small><b>${notifications.data.filter(item => !item.read_at).length}</b></div>
      </div>
      <div class="account-section"><h3>My bundle orders</h3>${renderTable(["Reference","Network","Recipient","Amount","Status","Date","Payment"], orderRows, "You have no bundle orders yet.")}</div>
      <div class="account-section"><h3>My payments</h3>${renderTable(["Provider","Amount","Status","Date"], paymentRows, "No payment records are available.")}</div>
      <div class="account-section"><h3>Notifications</h3>${renderTable(["Message","Date","Status"], notificationRows, "No notifications yet.")}</div>
      <div class="account-section"><h3>Saved recipients</h3>
        ${renderTable(["Name","Mobile / account","Bank","Action"], beneficiaryRows, "No saved recipients yet.")}
        <form id="beneficiaryForm" class="account-inline-form">
          <input name="display_name" placeholder="Recipient name" required maxlength="80">
          <input name="msisdn" placeholder="Malawi mobile number" maxlength="20">
          <button class="account-primary" type="submit">Save recipient</button>
        </form>
      </div>
      <div class="account-section"><h3>Customer support</h3>
        ${renderTable(["Reference","Subject","Status","Date"], ticketRows, "No support requests yet.")}
        <form id="ticketForm" class="account-inline-form">
          <input name="subject" placeholder="What do you need help with?" required maxlength="120">
          <textarea name="message" placeholder="Describe the issue" required maxlength="3000"></textarea>
          <button class="account-primary" type="submit">Submit support request</button>
        </form>
      </div>
      <div id="accountMessage" class="account-message" hidden></div>
      <div class="account-actions"><button id="refreshDashboard" class="account-secondary" type="button">Refresh</button><button id="signOutButton" class="account-primary" type="button">Sign out</button></div>
      <p class="account-footnote">Financial transfers, wallet balances and bill payments are not enabled. No money has been collected or transferred by this dashboard.</p>
    `);
    dialog.querySelector("#signOutButton").addEventListener("click", async () => {
      await db.auth.signOut(); user = null; updateAccountButtons(); renderAccountForm();
      setNotice("You have signed out.", "success");
    });
    dialog.querySelector("#refreshDashboard").addEventListener("click", renderCustomerDashboard);
    dialog.querySelectorAll("[data-pay-order]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true;
      const original = button.textContent;
      button.textContent = "Preparing checkout…";
      try {
        const result = await db.functions.invoke("create-paychangu-checkout", {
          body: { order_id: button.dataset.payOrder }
        });
        if (result.error) throw result.error;
        if (!result.data?.checkout_url) throw new Error(result.data?.error || "Secure checkout is not available.");
        window.location.assign(result.data.checkout_url);
      } catch (error) {
        button.disabled = false;
        button.textContent = original;
        setNotice(error.message || "Payment could not be started. No money has been collected.", "error");
      }
    }));

    dialog.querySelectorAll("[data-read]").forEach(button => button.addEventListener("click", async () => {
      const result = await db.from("customer_notifications").update({read_at:new Date().toISOString()}).eq("id", button.dataset.read);
      if (result.error) setNotice(result.error.message, "error"); else renderCustomerDashboard();
    }));
    dialog.querySelectorAll("[data-delete-beneficiary]").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Remove this saved recipient?")) return;
      const result = await db.from("saved_beneficiaries").delete().eq("id", button.dataset.deleteBeneficiary);
      if (result.error) setNotice(result.error.message, "error"); else renderCustomerDashboard();
    }));
    dialog.querySelector("#beneficiaryForm").addEventListener("submit", async event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const result = await db.from("saved_beneficiaries").insert({
        user_id:user.id, display_name:String(values.get("display_name") || "").trim(),
        msisdn:String(values.get("msisdn") || "").trim() || null
      });
      if (result.error) setNotice(result.error.message, "error"); else renderCustomerDashboard();
    });
    dialog.querySelector("#ticketForm").addEventListener("submit", async event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const result = await db.from("support_tickets").insert({
        user_id:user.id, subject:String(values.get("subject") || "").trim(),
        message:String(values.get("message") || "").trim(), status:"open", priority:"normal"
      }).select("id").single();
      if (result.error) setNotice(result.error.message, "error");
      else { await renderCustomerDashboard(); setNotice("Support request submitted. Reference: " + result.data.id, "success"); }
    });
  } catch (error) {
    renderShell("Your dashboard", '<p class="account-message error">' + esc(error.message || "Your account data could not be loaded.") + '</p><button id="retryDashboard" class="account-primary">Try again</button>');
    dialog.querySelector("#retryDashboard").addEventListener("click", renderCustomerDashboard);
  }
}
async function submitAdvertisingApplication(event){
  event.preventDefault();
  const form=event.currentTarget,status=document.getElementById("adBookingStatus"),button=document.getElementById("submitAdBooking");
  const say=(message,kind="info")=>{status.textContent=message;status.dataset.kind=kind;};
  if(!db||!ready){say("The secure service is still connecting. Please try again shortly.","error");return;}
  if(!user){say("Please sign in or create a customer account before submitting your banner.","error");await openAccount();return;}
  const values=new FormData(form),file=values.get("creative");
  const businessName=String(values.get("business_name")||"").trim();
  const email=String(values.get("contact_email")||"").trim();
  const phone=String(values.get("contact_phone")||"").trim();
  const payment=String(values.get("payment_method")||"");
  if(!businessName||!email||!phone||!file||!file.size){say("Complete all fields and select a banner image.","error");return;}
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){say("Use a JPG, PNG or WebP image.","error");return;}
  if(file.size>5*1024*1024){say("Banner image must be 5 MB or smaller.","error");return;}
  button.disabled=true;button.textContent="Submitting…";
  let uploadedPath=null;
  try{
    const packageResult=await db.from("advertising_packages").select("id,name,price_mwk,duration_days").eq("active",true).eq("name","Standard").eq("duration_days",7).eq("price_mwk",50000).limit(1).maybeSingle();
    if(packageResult.error)throw packageResult.error;
    if(!packageResult.data)throw Error("The Standard advertising package is not currently available.");
    const extension=file.type==="image/jpeg"?"jpg":file.type==="image/png"?"png":"webp";
    uploadedPath=user.id+"/"+crypto.randomUUID()+"."+extension;
    const upload=await db.storage.from("ad-creatives").upload(uploadedPath,file,{contentType:file.type,upsert:false});
    if(upload.error)throw upload.error;
    const creativeUrl=db.storage.from("ad-creatives").getPublicUrl(uploadedPath).data.publicUrl;
    const order=await db.from("advertising_orders").insert({
      user_id:user.id,package_id:packageResult.data.id,business_name:businessName,
      contact_email:email,contact_phone:phone,creative_url:creativeUrl,payment_method:payment,status:"pending"
    }).select("id").single();
    if(order.error)throw order.error;
    form.reset();
    say("Application submitted successfully. Reference: "+order.data.id+". Your banner is awaiting review. Payment is not yet confirmed.","success");
  }catch(error){
    if(uploadedPath)await db.storage.from("ad-creatives").remove([uploadedPath]);
    say(error.message||"We could not submit your application. Please try again.","error");
  }finally{button.disabled=false;button.textContent="Submit banner application";}
}
async function openAccount() {
  if (!dialog) return;
  if (!ready) {
    renderAccountForm();
    setNotice("Connecting to the secure account service…");
    if (!dialog.open) dialog.showModal();
    return;
  }
  if (user) await renderCustomerDashboard(); else renderAccountForm();
  if (!dialog.open) dialog.showModal();
}
async function renderNotificationFeed() {
  const host = document.querySelector("#notifications .empty-state");
  if (!host) return;
  if (!ready) { host.textContent = "Connecting to your notification centre…"; return; }
  if (!user) {
    host.innerHTML = '<span>Sign in to view your private account and campaign updates.</span> <button class="account-inline-btn" type="button" id="notificationSignIn">Sign in</button>';
    host.querySelector("#notificationSignIn")?.addEventListener("click", openAccount);
    return;
  }
  host.textContent = "Loading your notifications…";
  const result = await db.from("customer_notifications")
    .select("id,title,body,category,read_at,created_at")
    .eq("user_id", user.id).order("created_at", {ascending:false}).limit(8);
  if (result.error) { host.textContent = "Your notifications could not be loaded. Open your dashboard to try again."; return; }
  const items = result.data || [];
  if (!items.length) { host.textContent = "No notifications yet. New order and advertising updates will appear here."; return; }
  host.classList.remove("empty-state");
  host.innerHTML = '<div class="notification-feed">' + items.map(item =>
    '<article class="notification-item"><div><b>' + esc(item.title) + '</b><p>' + esc(item.body) +
    '</p><small>' + esc(dateText(item.created_at)) + ' · ' + (item.read_at ? 'Read' : 'Unread') +
    '</small></div></article>'
  ).join("") + '</div><button type="button" class="account-inline-btn" id="openNotificationDashboard">Open full notification centre</button>';
  host.querySelector("#openNotificationDashboard")?.addEventListener("click", openAccount);
}
async function initialise() {
  document.getElementById("adBookingForm")?.addEventListener("submit", submitAdvertisingApplication);
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet"; stylesheet.href = "css/account.css";
  document.head.appendChild(stylesheet);
  await loadSdk();
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}
  });
  const session = await db.auth.getSession();
  user = session.data.session?.user || null;
  ready = true; updateAccountButtons(); await renderNotificationFeed();
  db.auth.onAuthStateChange((_event, nextSession) => {
    user = nextSession?.user || null; updateAccountButtons(); renderNotificationFeed().catch(error => console.error("Notification feed failed:", error));
  });
}
["accountBtn", "accountBtn2"].forEach(id => {
  document.getElementById(id)?.addEventListener("click", event => { event.preventDefault(); openAccount(); });
});
if (dialog) dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
document.querySelectorAll(".nav-item").forEach(link => link.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  link.classList.add("active");
}));
initialise().catch(error => console.error("Customer account initialisation failed:", error));
