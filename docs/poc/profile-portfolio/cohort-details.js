const toggle = document.getElementById("language-toggle");
function applyLanguage(language) {
  const zh = language === "zh-TW";
  document.documentElement.lang = language;
  document.querySelectorAll("[data-en][data-zh]").forEach((node) => {
    node.textContent = zh ? node.dataset.zh : node.dataset.en;
  });
  toggle.textContent = zh ? "EN" : "繁中";
  toggle.setAttribute("aria-label", zh ? "切換為英文" : "Switch language to Traditional Chinese");
  localStorage.setItem("profile-poc-language", language);
}
toggle.addEventListener("click", () =>
  applyLanguage(document.documentElement.lang === "zh-TW" ? "en" : "zh-TW")
);
if (localStorage.getItem("profile-poc-language") === "zh-TW") applyLanguage("zh-TW");
