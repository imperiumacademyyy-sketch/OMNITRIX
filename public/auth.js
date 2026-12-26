import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Public project connection values. Never place provider API keys or Supabase
// service-role keys in frontend files.
const SUPABASE_URL = "https://wwazowqehgktefmjkhta.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_pIGc1-c2K3OvrA0JvsS_4g_JcMnrHsy";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (id) => document.getElementById(id);
let mode = "signup";
function status(message, error=false){ $("status").textContent=message; $("status").style.color=error?"#ffaaa9":"#c7b6ff"; }
function setMode(next){
  mode=next; const signup=next==="signup";
  $("signupTab").classList.toggle("active",signup); $("loginTab").classList.toggle("active",!signup);
  $("nameField").classList.toggle("hidden",!signup); $("usernameField").classList.toggle("hidden",!signup);
  $("formTitle").textContent=signup?"Create your account":"Welcome back";
  $("formSub").textContent=signup?"Establish your identity. Your account starts on the Free plan.":"Sign in to continue to your OMNITRIX account.";
  $("submitBtn").textContent=signup?"CREATE ACCOUNT ↗":"ENTER OMNIVERSE ↗"; status("");
}
$("signupTab").addEventListener("click",()=>setMode("signup"));
$("loginTab").addEventListener("click",()=>setMode("login"));

$("authForm").addEventListener("submit",async(e)=>{
  e.preventDefault(); const btn=$("submitBtn"); btn.disabled=true; status("Establishing secure connection…");
  const email=$("email").value.trim().toLowerCase(), password=$("password").value;
  try{
    if(mode==="signup"){
      const username=$("username").value.trim().toLowerCase();
      const full_name=$("fullName").value.trim();
      if(!/^[a-z0-9_]{3,24}$/.test(username)) throw new Error("Username must be 3–24 characters using letters, numbers or underscores.");
      if(!full_name) throw new Error("Please enter your name.");
      const {data,error}=await supabase.auth.signUp({email,password,options:{data:{username,full_name},emailRedirectTo:location.origin+"/auth.html"}});
      if(error) throw error;
      if(data.session) await showAccount(data.user);
      else status("Registration received. Check your email for the confirmation link, then return here to log in.");
    }else{
      const {data,error}=await supabase.auth.signInWithPassword({email,password});
      if(error) throw error; await showAccount(data.user);
    }
  }catch(err){status(err.message||"Authentication failed. Please try again.",true);}
  finally{btn.disabled=false;}
});
$("resetBtn").addEventListener("click",async()=>{
 const email=$("email").value.trim().toLowerCase();
 if(!email){status("Enter your email address first, then choose Forgot Password.",true);return;}
 const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/auth.html"});
 status(error?error.message:"If an account exists for that email, a password-reset link has been sent.",!!error);
});
async function showAccount(user){
 const {data:profile,error}=await supabase.from("profiles").select("username,full_name,plan,status,premium_expires_at").eq("id",user.id).maybeSingle();
 if(error) throw error;
 if(!profile) throw new Error("Your profile is not available yet. Confirm your email if required, then sign in again.");
 if(profile.status==="suspended") {await supabase.auth.signOut();throw new Error("This account is currently suspended. Contact OMNITRIX support.");}
 $("authPanel").classList.add("hidden"); $("accountPanel").style.display="block";
 const premium=profile.plan==="premium" && (!profile.premium_expires_at || new Date(profile.premium_expires_at)>new Date());
 $("planBadge").textContent=premium?"PREMIUM ACCESS":"FREE ACCESS";
 $("accountInfo").textContent=`${profile.full_name||"OMNITRIX user"} · @${profile.username} · ${user.email}`;
}
$("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();location.reload();});
$("continueBtn").addEventListener("click",()=>location.href="/index.html");
const {data:{session}}=await supabase.auth.getSession();
if(session){try{await showAccount(session.user)}catch(e){status(e.message,true)}}
supabase.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT")location.reload();});
