(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const valid = v => /^[A-Za-z0-9_-]{43}$/.test(v || "");
  const store = "motomotos.email.attempt";
  let attempt;
  if (valid(fragment.get("state")) && valid(fragment.get("challenge"))) {
    attempt = {state:fragment.get("state"), challenge:fragment.get("challenge"), lang:fragment.get("lang"), started:Date.now()};
    sessionStorage.setItem(store, JSON.stringify(attempt));
    history.replaceState(null, "", location.pathname);
  } else if (!location.hash) {
    try { attempt = JSON.parse(sessionStorage.getItem(store)); } catch { sessionStorage.removeItem(store); }
  }
  const lang = (attempt?.lang || navigator.language || "en").toLowerCase().replace(/_/g,"-");
  const locale = lang.startsWith("zh") ? (/hant|tw|hk|mo/.test(lang) ? "zh-Hant" : "zh-Hans") : (["de","ja","ko"].find(x=>lang.startsWith(x)) || "en");
  const copy = {
    "zh-Hans":["使用电子邮件登录","电子邮件","继续使用电子邮件","邮箱验证码","登录并返回 Motomotos","更换邮箱或重新发送","打开 Motomotos","服务条款","隐私政策","验证码已发送至","请从 Mac 上的 Motomotos 开始登录。","此登录请求已过期，请从 Mac 重新开始。","验证码有误或已过期。","请稍等再重新发送或验证。","暂时无法完成请求，请重试。","返回 Motomotos","邮箱已验证。请返回发起登录的 Mac 完成登录。"],
    "zh-Hant":["使用電子郵件登入","電子郵件","繼續使用電子郵件","電子郵件驗證碼","登入並返回 Motomotos","更換信箱或重新寄送","打開 Motomotos","服務條款","隱私權政策","驗證碼已寄至","請從 Mac 上的 Motomotos 開始登入。","登入要求已過期，請從 Mac 重新開始。","驗證碼錯誤或已過期。","請稍候再試。","暫時無法完成要求，請重試。","返回 Motomotos","電子郵件已驗證。請回到發起登入的 Mac 完成登入。"],
    en:["Sign in with email","Email address","Continue with email","Email code","Sign in and return to Motomotos","Change email or resend","Open Motomotos","Terms of service","Privacy policy","Code sent to","Start sign-in from Motomotos on your Mac.","This request expired. Start again on your Mac.","The code is incorrect or expired.","Please wait before trying again.","Could not complete the request. Try again.","Return to Motomotos","Email verified. Return to the Mac where you started sign-in."],
    de:["Mit E-Mail anmelden","E-Mail-Adresse","Mit E-Mail fortfahren","E-Mail-Code","Anmelden und zurück zu Motomotos","Adresse ändern oder erneut senden","Motomotos öffnen","Nutzungsbedingungen","Datenschutz","Code gesendet an","Starte die Anmeldung in Motomotos auf deinem Mac.","Anfrage abgelaufen. Bitte auf dem Mac neu starten.","Der Code ist falsch oder abgelaufen.","Bitte warte einen Moment.","Die Anfrage ist fehlgeschlagen. Bitte erneut versuchen.","Zurück zu Motomotos","E-Mail bestätigt. Schließe die Anmeldung auf deinem Mac ab."],
    ja:["メールでログイン","メールアドレス","メールで続ける","確認コード","ログインして Motomotos に戻る","アドレス変更・再送信","Motomotos を開く","利用規約","プライバシーポリシー","確認コードの送信先","Mac の Motomotos からログインを開始してください。","期限が切れました。Mac でもう一度お試しください。","確認コードが正しくないか、期限切れです。","しばらくしてからお試しください。","完了できませんでした。もう一度お試しください。","Motomotos に戻る","メールを確認しました。開始した Mac に戻ってください。"],
    ko:["이메일로 로그인","이메일 주소","이메일로 계속","이메일 인증 코드","로그인하고 Motomotos로 돌아가기","이메일 변경 또는 재전송","Motomotos 열기","이용 약관","개인정보 처리방침","인증 코드 전송 대상","Mac의 Motomotos에서 로그인을 시작하세요.","요청이 만료되었습니다. Mac에서 다시 시작하세요.","코드가 잘못되었거나 만료되었습니다.","잠시 후 다시 시도하세요.","요청을 완료할 수 없습니다. 다시 시도하세요.","Motomotos로 돌아가기","이메일이 확인되었습니다. 로그인을 시작한 Mac으로 돌아가세요."]
  }[locale];
  document.documentElement.lang = locale;
  document.title = "Motomotos · " + copy[0];
  ["heading","mailLabel","send","codeLabel","verify","edit","open","terms","privacy"].forEach((id,i)=>byId(id).textContent=copy[i]);
  function active() { return attempt && valid(attempt.state) && valid(attempt.challenge) && Date.now()-attempt.started < 600000; }
  function expired() {
    byId("emailForm").hidden = byId("codeForm").hidden = true;
    byId("destination").textContent = copy[attempt ? 11 : 10];
    byId("open").hidden = false;
    sessionStorage.removeItem(store);
  }
  if (!active()) { expired(); return; }
  byId("open").hidden = true;
  byId("emailForm").hidden = false;
  let address = "", busy = false;
  async function post(path, body) {
    const response = await fetch("/api/account/v1/"+path, {method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
  async function submit(action) {
    if (busy) return;
    if (!active()) { expired(); return; }
    busy=true;
    const buttons = document.querySelectorAll("button");
    buttons.forEach(b=>b.disabled=true);
    byId("error").textContent="";
    try { await action(); } catch (e) {
      byId("error").textContent = copy[e.message==="bad_code" ? 12 : e.message==="wait" ? 13 : 14];
    } finally { busy=false; buttons.forEach(b=>b.disabled=false); }
  }
  byId("emailForm").onsubmit = event => {
    event.preventDefault();
    submit(async () => {
      address=byId("email").value.trim();
      await post("otp/send",{email:address});
      byId("destination").textContent=copy[9]+" "+address;
      byId("emailForm").hidden=true; byId("codeForm").hidden=false; byId("code").focus();
    });
  };
  byId("edit").onclick = () => {
    byId("destination").textContent=byId("error").textContent=byId("code").value="";
    byId("codeForm").hidden=true; byId("emailForm").hidden=false; byId("email").focus();
  };
  byId("codeForm").onsubmit = event => {
    event.preventDefault();
    submit(async () => {
      const data=await post("motomotos/web/verify",{email:address,code:byId("code").value,code_challenge:attempt.challenge});
      if (!valid(data.code)) throw new Error("invalid_response");
      const dest=new URL("motomotos://auth/callback");
      dest.searchParams.set("state",attempt.state); dest.searchParams.set("code",data.code);
      byId("code").value=""; byId("codeForm").hidden=true;
      byId("heading").textContent=copy[15]; byId("destination").textContent=copy[16];
      const link=byId("open"); link.href=dest.href; link.textContent=copy[15]; link.hidden=false;
      sessionStorage.removeItem(store);
      location.assign(dest.href);
    });
  };
})();
