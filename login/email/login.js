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
  // 0–16 as before; 17 intro line, 18 code title, 19 verified title, 20 expired title, 21 not-started title.
  const copy = {
    "zh-Hans":["使用电子邮件登录","电子邮件","继续使用电子邮件","邮箱验证码","登录并返回 Motomotos","更换邮箱或重新发送","打开 Motomotos","服务条款","隐私政策","验证码已发送至","请从 Mac 上的 Motomotos 开始登录。","此登录请求已过期，请从 Mac 重新开始。","验证码有误或已过期。","请稍等再重新发送或验证。","暂时无法完成请求，请重试。","返回 Motomotos","邮箱已验证。请返回发起登录的 Mac 完成登录。","我们会把 6 位验证码发到你的邮箱。","输入验证码","邮箱已验证","登录请求已过期","请从 Mac 开始登录"],
    "zh-Hant":["使用電子郵件登入","電子郵件","繼續使用電子郵件","電子郵件驗證碼","登入並返回 Motomotos","更換信箱或重新寄送","打開 Motomotos","服務條款","隱私權政策","驗證碼已寄至","請從 Mac 上的 Motomotos 開始登入。","登入要求已過期，請從 Mac 重新開始。","驗證碼錯誤或已過期。","請稍候再試。","暫時無法完成要求，請重試。","返回 Motomotos","電子郵件已驗證。請回到發起登入的 Mac 完成登入。","我們會把 6 位數驗證碼寄到你的信箱。","輸入驗證碼","電子郵件已驗證","登入要求已過期","請從 Mac 開始登入"],
    en:["Sign in with email","Email address","Continue with email","Email code","Sign in and return to Motomotos","Change email or resend","Open Motomotos","Terms of service","Privacy policy","Code sent to","Start sign-in from Motomotos on your Mac.","This request expired. Start again on your Mac.","The code is incorrect or expired.","Please wait before trying again.","Could not complete the request. Try again.","Return to Motomotos","Email verified. Return to the Mac where you started sign-in.","We'll email you a 6-digit code.","Enter the code","Email verified","Request expired","Start on your Mac"],
    de:["Mit E-Mail anmelden","E-Mail-Adresse","Mit E-Mail fortfahren","E-Mail-Code","Anmelden und zurück zu Motomotos","Adresse ändern oder erneut senden","Motomotos öffnen","Nutzungsbedingungen","Datenschutz","Code gesendet an","Starte die Anmeldung in Motomotos auf deinem Mac.","Anfrage abgelaufen. Bitte auf dem Mac neu starten.","Der Code ist falsch oder abgelaufen.","Bitte warte einen Moment.","Die Anfrage ist fehlgeschlagen. Bitte erneut versuchen.","Zurück zu Motomotos","E-Mail bestätigt. Schließe die Anmeldung auf deinem Mac ab.","Wir senden dir einen 6-stelligen Code per E-Mail.","Code eingeben","E-Mail bestätigt","Anfrage abgelaufen","Auf dem Mac starten"],
    ja:["メールでログイン","メールアドレス","メールで続ける","確認コード","ログインして Motomotos に戻る","アドレス変更・再送信","Motomotos を開く","利用規約","プライバシーポリシー","確認コードの送信先","Mac の Motomotos からログインを開始してください。","期限が切れました。Mac でもう一度お試しください。","確認コードが正しくないか、期限切れです。","しばらくしてからお試しください。","完了できませんでした。もう一度お試しください。","Motomotos に戻る","メールを確認しました。開始した Mac に戻ってください。","6 桁の確認コードをメールでお送りします。","確認コードを入力","メールを確認しました","期限切れです","Mac から開始してください"],
    ko:["이메일로 로그인","이메일 주소","이메일로 계속","이메일 인증 코드","로그인하고 Motomotos로 돌아가기","이메일 변경 또는 재전송","Motomotos 열기","이용 약관","개인정보 처리방침","인증 코드 전송 대상","Mac의 Motomotos에서 로그인을 시작하세요.","요청이 만료되었습니다. Mac에서 다시 시작하세요.","코드가 잘못되었거나 만료되었습니다.","잠시 후 다시 시도하세요.","요청을 완료할 수 없습니다. 다시 시도하세요.","Motomotos로 돌아가기","이메일이 확인되었습니다. 로그인을 시작한 Mac으로 돌아가세요.","6자리 인증 코드를 이메일로 보내 드립니다.","인증 코드 입력","이메일 확인 완료","요청 만료","Mac에서 시작하세요"]
  }[locale];
  document.documentElement.lang = locale;
  document.title = "Motomotos · " + copy[0];
  ["heading","mailLabel","send","codeLabel","verify","edit","open","terms","privacy"].forEach((id,i)=>byId(id).textContent=copy[i]);

  // Page state drives the island title, its status light and the cat (CSS reads body[data-state]).
  const heading = byId("heading");
  function show(state, title) {
    document.body.dataset.state = state;
    if (heading.textContent !== title) {
      heading.textContent = title;
      heading.classList.remove("swap"); void heading.offsetWidth; heading.classList.add("swap");
    }
  }
  function sparks() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pill = byId("pill");
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.3, r = 130 + (i % 3) * 45, s = document.createElement("span");
      s.className = "spark";
      s.style.width = s.style.height = (4 + (i % 4) * 2) + "px";
      s.style.setProperty("--dx", Math.round(Math.cos(a) * r * 1.4) + "px");
      s.style.setProperty("--dy", Math.round(Math.sin(a) * r * 0.7 - 30) + "px");
      s.style.animationDelay = (200 + (i % 5) * 60) + "ms";
      pill.appendChild(s);
      setTimeout(() => s.remove(), 2400);
    }
  }
  // The cat looks at the pointer: pupils slide inside the eyes, the head tilts a little, the specular slides the other way.
  const cat = byId("cat");
  if (cat && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const eyes = cat.querySelectorAll(".eye"), spec = cat.querySelector(".spec"), head = cat.querySelector(".headg");
    let frame = 0, px = 0, py = 0;
    const look = () => {
      frame = 0;
      const r = cat.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.5;
      const dx = px - cx, dy = py - cy, dist = Math.hypot(dx, dy) || 1, f = Math.min(1, dist / 260);
      const ux = dx / dist * f, uy = dy / dist * f;
      eyes.forEach(e => e.style.transform = `translate(${(ux * 3.2).toFixed(2)}px,${(uy * 3.6).toFixed(2)}px)`);
      if (spec) spec.style.transform = `translate(${(-ux * 0.9).toFixed(2)}px,${(-uy * 0.6).toFixed(2)}px)`;
      if (head) head.style.transform = `rotate(${(Math.max(-1, Math.min(1, dx / 520)) * 4).toFixed(2)}deg)`;
    };
    addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; if (!frame) frame = requestAnimationFrame(look); }, {passive:true});
  }

  function active() { return attempt && valid(attempt.state) && valid(attempt.challenge) && Date.now()-attempt.started < 600000; }
  function expired() {
    byId("emailForm").hidden = byId("codeForm").hidden = true;
    byId("error").textContent = "";
    byId("destination").textContent = copy[attempt ? 11 : 10];
    show("expired", copy[attempt ? 20 : 21]);
    byId("open").classList.add("dark");
    byId("open").hidden = false;
    sessionStorage.removeItem(store);
  }
  if (!active()) { expired(); return; }
  byId("open").hidden = true;
  byId("emailForm").hidden = false;
  byId("destination").textContent = copy[17];
  show("email", copy[0]);
  let address = "", busy = false;
  async function post(path, body) {
    const response = await fetch("/api/account/v1/"+path, {method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
  async function submit(action, button) {
    if (busy) return;
    if (!active()) { expired(); return; }
    busy=true;
    const buttons = document.querySelectorAll("button");
    buttons.forEach(b=>b.disabled=true);
    button.classList.add("busy");
    byId("error").textContent="";
    document.body.classList.remove("bad");
    try { await action(); } catch (e) {
      byId("error").textContent = copy[e.message==="bad_code" ? 12 : e.message==="wait" ? 13 : 14];
      if (e.message==="bad_code") document.body.classList.add("bad");
    } finally { busy=false; button.classList.remove("busy"); buttons.forEach(b=>b.disabled=false); }
  }
  byId("code").addEventListener("input", () => document.body.classList.remove("bad"));
  byId("emailForm").onsubmit = event => {
    event.preventDefault();
    submit(async () => {
      address=byId("email").value.trim();
      await post("otp/send",{email:address});
      const dest = byId("destination");
      dest.textContent = copy[9] + " ";
      const strong = document.createElement("strong"); strong.textContent = address; dest.appendChild(strong);
      byId("emailForm").hidden=true; byId("codeForm").hidden=false; byId("code").focus();
      show("code", copy[18]);
    }, byId("send"));
  };
  byId("edit").onclick = () => {
    byId("error").textContent=byId("code").value="";
    document.body.classList.remove("bad");
    byId("destination").textContent = copy[17];
    byId("codeForm").hidden=true; byId("emailForm").hidden=false; byId("email").focus();
    show("email", copy[0]);
  };
  byId("codeForm").onsubmit = event => {
    event.preventDefault();
    submit(async () => {
      const data=await post("motomotos/web/verify",{email:address,code:byId("code").value,code_challenge:attempt.challenge});
      if (!valid(data.code)) throw new Error("invalid_response");
      const dest=new URL("motomotos://auth/callback");
      dest.searchParams.set("state",attempt.state); dest.searchParams.set("code",data.code);
      byId("code").value=""; byId("codeForm").hidden=true;
      show("done", copy[19]);
      sparks();
      byId("destination").textContent=copy[16];
      const link=byId("open"); link.href=dest.href; link.textContent=copy[15]; link.classList.remove("dark"); link.hidden=false;
      sessionStorage.removeItem(store);
      location.assign(dest.href);
    }, byId("verify"));
  };
})();
