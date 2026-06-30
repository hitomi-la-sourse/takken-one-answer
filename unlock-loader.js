(function () {
  const encrypted = window.TAKKEN_ENCRYPTED_QUESTION_DATA;
  const savedKey = "takken-one-answer-data-passphrase-v1";

  if (!encrypted) {
    showUnlock("暗号化データを読み込めませんでした。");
    return;
  }

  function bytesFromBase64(value) {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  }

  async function decryptData(passphrase) {
    const encoder = new TextEncoder();
    const baseKey = await crypto.subtle.importKey(
      "raw",
      encoder.encode(passphrase),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    const key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        hash: encrypted.kdf.hash,
        salt: bytesFromBase64(encrypted.kdf.salt),
        iterations: encrypted.kdf.iterations,
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"],
    );
    const plainBytes = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: bytesFromBase64(encrypted.cipher.iv),
      },
      key,
      bytesFromBase64(encrypted.payload),
    );
    return JSON.parse(new TextDecoder().decode(plainBytes));
  }

  function loadApp(data) {
    window.TAKKEN_QUESTION_DATA = data;
    const existing = document.querySelector("[data-unlock-panel]");
    if (existing) existing.remove();
    const script = document.createElement("script");
    script.src = "./app.js";
    document.body.appendChild(script);
  }

  async function tryUnlock(passphrase, remember) {
    const data = await decryptData(passphrase);
    if (remember) {
      localStorage.setItem(savedKey, passphrase);
    } else {
      localStorage.removeItem(savedKey);
    }
    loadApp(data);
  }

  function showUnlock(message) {
    const panel = document.createElement("div");
    panel.dataset.unlockPanel = "true";
    panel.innerHTML = `
      <style>
        [data-unlock-panel] {
          position: fixed;
          inset: 0;
          z-index: 20;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(247, 245, 239, 0.94);
          backdrop-filter: blur(10px);
        }
        .unlock-card {
          width: min(440px, 100%);
          display: grid;
          gap: 14px;
          border: 1px solid #ded7c8;
          border-radius: 8px;
          background: #fffdf8;
          padding: 22px;
          box-shadow: 0 18px 45px rgba(45, 38, 25, 0.16);
          color: #1f2833;
        }
        .unlock-card h2 {
          margin: 0;
          font-size: 22px;
        }
        .unlock-card p {
          margin: 0;
          color: #6f756f;
          line-height: 1.6;
        }
        .unlock-card label {
          display: grid;
          gap: 6px;
          color: #6f756f;
          font-size: 12px;
          font-weight: 800;
        }
        .unlock-card input[type="password"] {
          width: 100%;
          min-height: 44px;
          border: 1px solid #ded7c8;
          border-radius: 6px;
          padding: 0 12px;
          font: inherit;
        }
        .unlock-remember {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #1f2833;
          font-size: 14px;
          font-weight: 700;
        }
        .unlock-card button {
          min-height: 44px;
          border: 1px solid #174d4d;
          border-radius: 6px;
          background: #174d4d;
          color: white;
          font: inherit;
          font-weight: 800;
        }
        .unlock-error {
          min-height: 20px;
          color: #b65348;
          font-weight: 800;
        }
      </style>
      <form class="unlock-card">
        <h2>データを開く</h2>
        <p>合言葉を入力してください。</p>
        <label>
          合言葉
          <input name="passphrase" type="password" autocomplete="current-password" required />
        </label>
        <label class="unlock-remember">
          <input name="remember" type="checkbox" checked />
          この端末に保存
        </label>
        <button type="submit">開く</button>
        <p class="unlock-error">${message || ""}</p>
      </form>
    `;
    document.body.appendChild(panel);

    const form = panel.querySelector("form");
    const input = panel.querySelector("input[name='passphrase']");
    const error = panel.querySelector(".unlock-error");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      error.textContent = "";
      form.querySelector("button").disabled = true;
      try {
        await tryUnlock(input.value, form.elements.remember.checked);
      } catch {
        error.textContent = "合言葉が違います。";
        form.querySelector("button").disabled = false;
      }
    });
    input.focus();
  }

  const saved = localStorage.getItem(savedKey);
  if (saved) {
    tryUnlock(saved, true).catch(() => {
      localStorage.removeItem(savedKey);
      showUnlock("保存された合言葉では開けませんでした。");
    });
  } else {
    showUnlock("");
  }
})();
