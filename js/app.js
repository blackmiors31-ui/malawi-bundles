const catalog={
Data:{Airtel:[["MoFaya Daily","750 MB","24 hours","MWK 1,000"],["MoFaya Daily","2.6 GB","24 hours","MWK 2,000"],["MoFaya Weekly","2.3 GB","7 days","MWK 2,000"],["MoFaya Weekly","22 GB","7 days","MWK 12,000"],["MoFaya Monthly","5.9 GB","30 days","MWK 10,000"],["MoFaya Monthly","28 GB","30 days","MWK 22,000"],["MoFaya Monthly","66 GB","30 days","MWK 40,000"]],TNM:[]},
Combo:{Airtel:[["ChezaFaya Daily","120 MB · 9 mins · 30 SMS","24 hours","MWK 500"],["ChezaFaya Monthly","15 GB · 500 mins · 750 SMS","30 days","MWK 20,000"],["ChezaFaya Monthly","110 GB · 3,000 mins · 1,500 SMS","30 days","MWK 80,000"]],TNM:[]},
Voice:{Airtel:[["Chezani Daily","130 minutes","24 hours","MWK 1,500"],["Chezani Monthly","2,500 minutes","30 days","MWK 15,000"]],TNM:[]},
SMS:{Airtel:[["Timasuke Daily","99 SMS","24 hours","MWK 50"],["Timasuke Weekly","1,125 SMS","7 days","MWK 250"],["Timasuke Monthly","3,275 SMS","30 days","MWK 550"]],TNM:[]},
Night:{Airtel:[["Night Data","4 GB","24 hours · 11 PM–6 AM","MWK 1,000"],["Unlimited Monthly Night","Unlimited data + 200 mins","30 days · 11 PM–6 AM","MWK 12,000"]],TNM:[]}};
let network="Airtel",category="Data",selected=null,lang="en";const $=s=>document.querySelector(s);
const words={ny:{account:"Akaunti",eyebrow:"ZOSAVUTA • ZACHANGU • ZA KU MALAWI",heroTitle:"Sankhani <em>bundle</em> yanu ya ku Malawi.",heroText:"Gulani mosavuta. Khalani olumikizana ndi anthu anu, kulikonse ku Malawi.",explore:"Onani ma bundle",easy:"Zosavuta kugwiritsa ntchito",chooseNetwork:"Sankhani netiweki",networkHelp:"Sankhani netiweki ya nambala yanu ya foni.",bundleTitle:"Sankhani bundle imene mukufuna",bundleHelp:"Sankhani mtundu wa bundle kuti muone zosankha.",data:"📶 Data",combo:"📦 Combo",voice:"📞 Voice",sms:"✉ SMS",night:"🌙 Night",dataLabel:"Data",comboLabel:"Combo",voiceLabel:"Voice",smsLabel:"SMS",nightLabel:"Night",dataLabel:"Data",comboLabel:"Combo",voiceLabel:"Mawu",smsLabel:"SMS",nightLabel:"Usiku",reviewTitle:"Onani zomwe mwasankha",phoneHelp:"Lowetsani nambala ya foni ya ku Malawi.",phone:"Nambala ya foni",reviewButton:"Onani oda",prototype:"Ichi ndi chithunzithunzi chokha. Malipiro ndi kutumiza ma bundle sizinayatsidwebe.",accountTitle:"Pangani akaunti / Lowani",accountExplain:"Gwiritsani ntchito nambala yanu ya foni. Tidzatumiza nambala yotsimikizira (OTP).",accountPending:"Kulembetsa kukukonzedwa",accountNote:"Ma akaunti enieni amafunika seva yotetezeka ndi SMS OTP. Sitikusungabe maakaunti kapena mawu achinsinsi pano."},en:{account:"Account",eyebrow:"SIMPLE • FAST • MADE FOR MALAWI",heroTitle:"Choose your <em>Malawi bundle.</em>",heroText:"Buy with ease. Stay connected with your people, wherever you are in Malawi.",explore:"Explore bundles",easy:"Easy to use",chooseNetwork:"Choose your network",networkHelp:"Select the network for the phone number you want to top up.",bundleTitle:"Find the bundle you need",bundleHelp:"Choose a bundle type to explore the options.",data:"📶 Data",combo:"📦 Combo",voice:"📞 Voice",sms:"✉ SMS",night:"🌙 Night",reviewTitle:"Review your selection",phoneHelp:"Enter your Malawi phone number.",phone:"Phone number",reviewButton:"Review order",prototype:"Preview only. Payments and bundle delivery are not active yet.",accountTitle:"Create account / Sign in",accountExplain:"Use your mobile number. A verification code (OTP) will be sent to you.",accountPending:"Account registration coming soon",accountNote:"Real accounts require a secure server and SMS OTP service. Accounts and passwords are not stored yet."}};
function translate(){document.querySelectorAll("[data-i18n]").forEach(el=>{const k=el.dataset.i18n;if(words[lang][k])el.innerHTML=words[lang][k]});document.querySelectorAll("[data-lang]").forEach(b=>b.classList.toggle("active",b.dataset.lang===lang));}
document.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",()=>{lang=b.dataset.lang;translate();render()}));
function render(){const items=(catalog[category]||{})[network]||[];$("#bundleList").innerHTML=items.length?items.map((b,i)=>'<article class="bundle '+(selected===i?"selected":"")+'"><span class="duration">'+b[2]+'</span><h3>'+b[0]+'</h3><span class="duration">'+b[1]+'</span><div class="price">'+b[3]+'</div><button data-index="'+i+'">'+(selected===i?(lang==="ny"?"Wasankha ✓":"Selected ✓"):(lang==="ny"?"Sankha bundle":"Choose bundle"))+'</button></article>').join(""):'<div class="catalog-empty"><b>'+(lang==="ny"?"Zosankha za netiwekiyi zikutsimikiziridwa.":"Catalogue being verified for this network.")+'</b><p>'+(lang==="ny"?"Sitikufuna kukupatsani mitengo yolakwika. TNM ili ndi Data, Voice, SMS ndi Yanga bundles; mitengo yonse iyenera kutsimikiziridwa kaye.":"We do not want to show you incorrect prices. TNM lists Data, Voice, SMS and Yanga bundles; full prices need verification before publication.")+'</p></div>';
document.querySelectorAll("[data-index]").forEach(btn=>btn.addEventListener("click",()=>{selected=+btn.dataset.index;render();updateSummary()}));updateSummary();}
function updateSummary(){const b=selected===null?null:((catalog[category]||{})[network]||[])[selected];$("#summary").textContent=b?network+" · "+category+" · "+b[0]+" · "+b[1]+" · "+b[3]:(lang==="ny"?"Sankhani bundle kuti muone chidule cha oda yanu.":"Choose a bundle to see your order summary.");}
document.querySelectorAll("[data-network]").forEach(btn=>btn.addEventListener("click",()=>{network=btn.dataset.network;selected=null;document.querySelectorAll("[data-network]").forEach(x=>x.classList.toggle("active",x===btn));render()}));
document.querySelectorAll("[data-category]").forEach(btn=>btn.addEventListener("click",()=>{category=btn.dataset.category;selected=null;document.querySelectorAll("[data-category]").forEach(x=>x.classList.toggle("active",x===btn));render()}));
$("#accountBtn").addEventListener("click",()=>$("#accountDialog").showModal());$("#notificationBtn").addEventListener("click",()=>$("#notificationDialog").showModal());$("#settingsBtn").addEventListener("click",()=>$("#settingsDialog").showModal());

// Main navigation
$("#mainNotifications").addEventListener("click",()=>$("#notificationDialog").showModal());
$("#mainBuyBundles").addEventListener("click",()=>$("#networks").scrollIntoView({behavior:"smooth"}));
$("#mainTNM").addEventListener("click",()=>{document.querySelector('[data-network="TNM"]').click();$("#networks").scrollIntoView({behavior:"smooth"});});
$("#mainAirtel").addEventListener("click",()=>{document.querySelector('[data-network="Airtel"]').click();$("#networks").scrollIntoView({behavior:"smooth"});});
$("#mainSettings").addEventListener("click",()=>$("#settingsDialog").showModal());
$("#mainAllServices").addEventListener("click",()=>$("#allServices").scrollIntoView({behavior:"smooth"}));

// Five independent opacity controls (0% transparent, 100% fully solid)
const colourDefaults={black:100,charcoal:100,red:100,green:100,white:100};
const colourKeys=Object.keys(colourDefaults);
function applyColourOpacity(key,value){
  const amount=Math.max(0,Math.min(100,Number(value)));
  document.documentElement.style.setProperty("--"+key+"-opacity",String(amount/100));
  const output=$("#"+key+"Value");if(output)output.textContent=amount+"%";
}
function loadColourSettings(){
  let saved={};try{saved=JSON.parse(localStorage.getItem("malawiBundlesColourOpacity")||"{}")}catch(e){}
  colourKeys.forEach(key=>{const value=Number.isFinite(saved[key])?saved[key]:colourDefaults[key];const slider=$("#"+key+"Opacity");if(slider)slider.value=value;applyColourOpacity(key,value);});
}
colourKeys.forEach(key=>$("#"+key+"Opacity").addEventListener("input",event=>applyColourOpacity(key,event.target.value)));
$("#saveColours").addEventListener("click",()=>{
  const settings={};colourKeys.forEach(key=>settings[key]=Number($("#"+key+"Opacity").value));
  try{localStorage.setItem("malawiBundlesColourOpacity",JSON.stringify(settings));}catch(e){}
  $("#settingsDialog").close();
});
$("#resetColours").addEventListener("click",()=>{
  colourKeys.forEach(key=>{const slider=$("#"+key+"Opacity");slider.value=colourDefaults[key];applyColourOpacity(key,colourDefaults[key]);});
  try{localStorage.removeItem("malawiBundlesColourOpacity")}catch(e){}
});

$("#reviewBtn").addEventListener("click",()=>{const phone=$("#phone").value.replace(/\s/g,""),b=selected===null?null:((catalog[category]||{})[network]||[])[selected];if(!/^0\d{9}$/.test(phone)){alert("Enter a valid 10-digit Malawi phone number.");return}if(!b){alert("Choose a verified bundle first.");return}$("#reviewDetails").innerHTML='<b>Network:</b> '+network+'<br><b>Bundle:</b> '+b[0]+'<br><b>Allowance:</b> '+b[1]+'<br><b>Validity:</b> '+b[2]+'<br><b>Price:</b> '+b[3]+'<br><b>Phone:</b> '+phone;$("#reviewDialog").showModal()});$("#doneBtn").addEventListener("click",()=>$("#reviewDialog").close());loadColourSettings();translate();render();