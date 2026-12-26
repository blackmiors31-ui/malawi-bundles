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
  `;
  document.head.appendChild(style);

  const screen=document.createElement("div");
  screen.className="admin-auth-screen";
  screen.innerHTML='<section class="admin-auth-card"><div class="admin-auth-brand">MALAWI BUNDLES · SECURE ADMIN</div><h1>Administrator sign in</h1><p>Use your approved staff account. Customer accounts do not automatically have administrator access.</p><form id="adminLogin"><label>Email address</label><input name="email" type="email" autocomplete="username" required><label>Password</label><input name="password" type="password" autocomplete="current-password" required><button type="submit">Sign in securely</button></form><div id="adminAuthError" class="admin-auth-error" hidden></div></section>';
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
  }
  async function refreshCounts(client,role){
    const stats=document.querySelectorAll(".stats article strong");
    if(!stats.length)return;
    const canSeeCustomers=["super_admin","support_admin","technical_admin"].includes(role);
    const canSeeOrders=["super_admin","bundle_manager","support_admin","finance_admin","technical_admin"].includes(role);
    const canSeePayments=["super_admin","finance_admin"].includes(role);
    const tasks=[
      canSeeCustomers?client.from("profiles").select("*",{count:"exact",head:true}):Promise.resolve({count:null}),
      canSeeOrders?client.from("bundle_orders").select("*",{count:"exact",head:true}).eq("status","fulfilled"):Promise.resolve({count:null}),
      canSeeOrders?client.from("bundle_orders").select("*",{count:"exact",head:true}).in("status",["pending","awaiting_payment","processing"]):Promise.resolve({count:null})
    ];
    const values=await Promise.all(tasks);
    if(stats[0]&&values[0].count!==null)stats[0].textContent=String(values[0].count??0);
    if(stats[1]&&values[1].count!==null)stats[1].textContent=String(values[1].count??0);
    if(stats[3]&&values[2].count!==null)stats[3].textContent=String(values[2].count??0);
  }
  async function main(){
    await loadSdk();
    const client=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    const form=document.getElementById("adminLogin");
    form.addEventListener("submit",async event=>{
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
    });
    const session=await client.auth.getSession();
    if(session.data.session){
      const membership=await client.from("admin_memberships").select("role,active").eq("user_id",session.data.session.user.id).maybeSingle();
      if(membership.data?.active===true){await enter(client,session.data.session.user,membership.data.role);return;}
      await client.auth.signOut();
    }
  }
  main().catch(err=>error(err.message||"Could not connect to the secure administrator service."));
})();