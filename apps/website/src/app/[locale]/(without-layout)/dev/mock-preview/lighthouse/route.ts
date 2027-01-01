import { routing } from "@daodao/i18n/routing";
import { NextResponse } from "next/server";


export const dynamic = "force-static";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const html = /* html */ `<!doctype html><html lang="zh-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>島島阿學 燈塔 v2</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700&family=Anonymous+Pro:wght@400;700&display=swap">
<style>
:root{
  color-scheme:light;
  --primary-base:#16B9B3; --primary-darker:#0D7A77; --primary-lighter:#66D4CF; --primary-lightest:#B3E8E6; --primary-pale:#D9F3F5; --primary-palest:#E6F7F9;
  --bg-dark:#0D3036; --text-dark:#2E6865; --text-muted:#5E7378; --light-gray:#9FB5B8; --bg-gray:#E4EAE9; --very-light-gray:#F4F6F6;
  --page:#F7FDFB; --white:#FFFFFF; --mint-chip:#E7FAF7; --mint-chip-text:#0D5B59; --heat-empty:#EDF8F6;
  --tips:#FFA10B; --tips-text:#A95D00;
  --f-body:"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;
  --f-mono:"Anonymous Pro",ui-monospace,Menlo,monospace;
  --s-1:.875rem; --s0:1rem; --s1:1.125rem; --s2:clamp(1.3rem,1.15rem + .6vw,1.5rem); --s3:clamp(1.75rem,1.4rem + 1.2vw,2.25rem); --s4:clamp(2rem,1.5rem + 2.2vw,3.1rem);
  --wrap:1160px;
}
html{scroll-behavior:smooth}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--bg-dark);font-family:var(--f-body);font-size:var(--s0);line-height:1.75;-webkit-font-smoothing:antialiased}
body::before{content:"";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top,0px);z-index:10;background:var(--white)}
.wrap{max-width:var(--wrap);margin-inline:auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
@media (min-width:720px){.wrap{padding-left:max(32px,env(safe-area-inset-left,0px));padding-right:max(32px,env(safe-area-inset-right,0px))}}
h1,h2,h3{margin:0;line-height:1.35;text-wrap:balance;font-weight:700}
p{margin:0}
img{max-width:100%;height:auto;display:block}
a{color:var(--primary-darker)}
:focus-visible{outline:2px solid var(--primary-base);outline-offset:3px;border-radius:8px}
.mono{font-family:var(--f-mono);font-variant-numeric:tabular-nums}
.eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:var(--s-1);font-weight:600;color:var(--bg-dark);letter-spacing:.06em}
.lede{color:var(--text-body);font-size:var(--s1);max-width:34em}
.h2{font-size:var(--s3);color:var(--primary-darker)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;min-height:48px;padding:0 1.6em;border-radius:999px;font:600 var(--s0)/1 var(--f-body);text-decoration:none;cursor:pointer;border:2px solid transparent;transition:background .2s,color .2s,box-shadow .2s}
.btn-orange{background:var(--tips);border-color:var(--tips);color:var(--white);box-shadow:0 8px 10px 0 rgba(255,161,11,.2)}
.btn-orange:hover{background:var(--white);color:var(--tips-text);box-shadow:0 12px 20px 0 rgba(255,161,11,.3)}
.btn-outline{background:var(--white);border:1px solid var(--bg-gray);color:var(--text-dark)}
.btn-outline:hover{border-color:var(--primary-base);color:var(--primary-darker)}
.btn-sm{min-height:40px;padding:0 1.1em;font-size:var(--s-1)}
.btn-huge{min-height:56px;padding:0 2.2em;font-size:var(--s1)}
.nav{position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--white)}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;max-width:1160px;min-height:54px}
.nav{border-bottom:1px solid var(--bg-gray)}
.nav-logo{display:inline-flex;align-items:center;min-height:44px}
.nav-logo img{width:142px;height:auto}
.nav-links,.product-links{display:flex;align-items:center;gap:clamp(12px,3vw,32px)}
.nav-links a,.product-links a{font-weight:650;color:var(--primary-darker);text-decoration:none;text-underline-offset:5px}
.nav-links a:hover,.product-links a:hover,.nav-links a[aria-current="page"],.product-links a[aria-current="page"]{text-decoration:underline;text-decoration-color:var(--primary-base);text-decoration-thickness:3px}
.nav-links .login-link{padding:4px 12px;border:1px solid currentColor;border-radius:999px}
.nav-links .login-link:hover{background:var(--primary-palest);text-decoration:none}
.product-links{justify-content:center;padding:12px 16px;background:var(--white);border-bottom:1px solid var(--bg-gray)}
@media(max-width:640px){.nav .wrap{flex-wrap:wrap;gap:0;padding-block:4px}.nav-logo img{width:105px}.nav-links{width:100%;justify-content:space-between;gap:5px;flex-wrap:wrap}.nav-links a{font-size:.875rem;padding-block:6px}.nav-links .login-link{padding:4px 8px}}
.hero{position:relative;overflow:visible;min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding-block:clamp(48px,7vw,96px) clamp(56px,7vw,104px);background:linear-gradient(145deg,var(--page) 0%,#E8F7F5 60%,#D4F0F5 100%)}
@media(min-width:600px){.hero{min-height:100svh}}
.hero .wrap{position:relative;z-index:1;display:grid;gap:48px;align-items:center}
@media (min-width:980px){.hero .wrap{max-width:1080px;grid-template-columns:minmax(0,1fr) minmax(0,440px);gap:56px}}
.hero-copy{position:relative}
.hero-copy .eyebrow{gap:0}
.hero-copy .eyebrow strong{color:var(--mint-chip-text);font-weight:700}
.hero h1{font-size:clamp(1.65rem,1.1rem + 2.4vw,3.1rem);color:var(--bg-dark);margin-block:16px 20px;text-wrap:pretty}
.hero h1 span{color:var(--primary-darker);display:block}
.cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;margin-top:30px}
.cta-note{font-size:var(--s-1);color:var(--text-muted)}
.hero-quote .hq-body{padding:20px 22px 8px}
.hero-quote .hq-text{margin-top:12px;font-size:var(--s1);line-height:1.7;color:var(--bg-dark);font-weight:500}
.hero-shapes{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.hero-shapes img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:left top;opacity:.85;pointer-events:none}
.hero-visual{position:relative;overflow:visible;max-width:100%}.frame{background:var(--white);border:1px solid var(--bg-gray);border-radius:20px;box-shadow:0 30px 60px -30px rgba(13,48,54,.28);overflow:hidden;min-width:0;max-width:100%}
.frame-top{display:flex;align-items:center;gap:10px;padding:14px 32px;border-bottom:1px solid var(--bg-gray)}
.frame-top .back{font-size:.75rem;color:var(--text-muted)}
.frame-top strong{font-size:var(--s-1);color:var(--bg-dark)}
.tabs{display:flex;gap:6px;padding:12px 32px 0;flex-wrap:wrap}
.tab{font-size:.78rem;padding:5px 12px;border-radius:999px;color:var(--text-muted);background:var(--very-light-gray)}
.tab.on{background:var(--white);color:var(--bg-dark);border:1.5px solid var(--bg-dark)}
.focus-label{font-size:.72rem;font-weight:700;color:var(--text-muted);padding:0 32px;padding-bottom:6px}
.focus-preview{display:grid;gap:8px;padding:14px 32px}
.focus-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border:1px solid var(--bg-gray);border-radius:12px;background:var(--page);font-size:.8rem}
.focus-row .name{font-weight:600;color:var(--bg-dark)}
.focus-row .days{font-size:.72rem;color:var(--tips-text);font-weight:600}
.focus-row .act{font-size:.72rem;padding:4px 10px;border-radius:999px;background:var(--primary-base);color:var(--white);font-weight:600}
@keyframes rowSlideIn{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:translateX(0)}}
.fr-anim-1{opacity:0;animation:rowSlideIn .5s .3s ease forwards}
.fr-anim-2{opacity:0;animation:rowSlideIn .5s .9s ease forwards}
.fr-anim-3{opacity:0;animation:rowSlideIn .5s 1.5s ease forwards}
/* mobile: 靜態排在 frame 下方 */
.hv-avatars{display:flex;align-items:flex-end;gap:12px;padding-top:16px;pointer-events:none;z-index:2}
.hv-av{opacity:0;position:relative}
/* desktop: 絕對定位覆蓋在 hero-visual 上 */
@media (min-width:980px){
  .hv-avatars{position:absolute;inset:0;display:block;padding:0}
  .hv-av{position:absolute}
}
@keyframes avatarPop{from{opacity:0;transform:scale(.5)}65%{transform:scale(1.08)}to{opacity:1;transform:scale(1)}}
@keyframes avFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
.hv-av img{border-radius:50%;object-fit:cover;object-position:top;box-shadow:0 6px 20px rgba(0,0,0,.2);border:3px solid var(--white);display:block}
/* mobile: 老師最大，學生依序縮小，左→右排列 */
.hv-teacher img{width:80px;height:80px;border-width:4px}
.hv-s1 img,.hv-s2 img,.hv-s3 img{width:60px;height:60px}
/* pop-in 結束後接浮動循環（delay = pop delay + pop duration） */
.hv-teacher{animation:avatarPop .6s 1.6s cubic-bezier(.34,1.56,.64,1) forwards,avFloat 3.2s 2.2s ease-in-out infinite}
/* mobile: 話泡在導師頭像上方，可換行 */
.hv-avatars{padding-top:110px}
.hv-teacher-bubble{position:absolute;bottom:calc(100% + 12px);left:0;width:max-content;max-width:min(300px,calc(100vw - 48px));background:var(--white);border-radius:14px;padding:10px 14px;font-size:.85rem;line-height:1.6;color:var(--text-body);box-shadow:0 4px 16px rgba(0,0,0,.14);opacity:0;animation:bubblePop .4s 2.8s cubic-bezier(.34,1.56,.64,1) forwards}
.hv-teacher-bubble::after{content:'';position:absolute;top:100%;left:32px;border:8px solid transparent;border-top-color:var(--white);border-bottom:none}
@keyframes bubblePop{from{opacity:0;transform:scale(.7) translateY(6px)}to{opacity:1;transform:scale(1) translateY(0)}}
.hv-s1{animation:avatarPop .5s 2.2s cubic-bezier(.34,1.56,.64,1) forwards,avFloat 3.6s 2.7s ease-in-out infinite}
.hv-s2{animation:avatarPop .5s 2.6s cubic-bezier(.34,1.56,.64,1) forwards,avFloat 2.8s 3.1s ease-in-out infinite}
.hv-s3{animation:avatarPop .5s 3.0s cubic-bezier(.34,1.56,.64,1) forwards,avFloat 3.4s 3.5s ease-in-out infinite}
/* desktop: 絕對定位覆寫 */
@media (min-width:980px){
  .hv-teacher img{width:130px;height:130px}
  .hv-s1 img,.hv-s2 img,.hv-s3 img{width:80px;height:80px}
  .hv-teacher{right:-24px;bottom:-110px}
  .hv-s1{left:-10px;top:-100px}
  .hv-s2{left:60px;top:-70px}
  .hv-s3{left:130px;top:-100px}
  .hv-teacher-bubble{top:50%;bottom:auto;left:auto;right:calc(100% + 14px);transform:translateY(-50%);width:auto;max-width:none;font-size:.9rem;white-space:nowrap}
  .hv-teacher-bubble::after{top:50%;left:auto;right:-8px;transform:translateY(-50%);border:8px solid transparent;border-left-color:var(--white);border-right:none}
}
section{padding-block:clamp(64px,8vw,112px)}
.sec-head{display:grid;gap:12px;max-width:46em;margin-bottom:48px}
.sec-head.center{margin-inline:auto;text-align:center;justify-items:center}
.white-band{background:var(--white)}
.pillars{padding-block:clamp(120px,14vw,200px);position:relative;overflow-x:clip;overflow-y:visible}
.pillar-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));position:relative;z-index:1}
.pillars .sec-head{position:relative;z-index:1;margin-bottom:48px}
.shape-bg{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:visible}
.sh{position:absolute}
.sh svg{width:100%;height:100%;display:block}
@keyframes shFloat1{0%,100%{transform:rotate(-8deg) translateY(0)}50%{transform:rotate(-8deg) translateY(-14px)}}
@keyframes shFloat2{0%,100%{transform:rotate(5deg) translateY(0)}50%{transform:rotate(5deg) translateY(12px)}}
@keyframes shFloat3{0%,100%{transform:rotate(-3deg) translateY(0)}50%{transform:rotate(-3deg) translateY(-10px)}}
@keyframes shFloat4{0%,100%{transform:rotate(10deg) translateY(0)}50%{transform:rotate(10deg) translateY(16px)}}
@keyframes shFloat5{0%,100%{transform:rotate(-12deg) translateY(0)}50%{transform:rotate(-12deg) translateY(-8px)}}
.pillar{background:var(--white);border:1px solid var(--bg-gray);border-radius:24px;padding:28px 26px;display:grid;gap:12px;align-content:start;box-shadow:0 24px 50px -38px rgba(13,48,54,.3);transition:transform .4s ease,box-shadow .4s ease}
.pillar .ic{width:48px;height:48px;border-radius:14px;background:var(--primary-palest);display:grid;place-items:center;color:var(--primary-darker)}
.pillar h3{font-size:var(--s2);color:var(--primary-darker)}
.pillar p{color:var(--text-muted)}
@media (min-width:760px){
  .pillar-grid{grid-template-columns:repeat(3,1fr);gap:24px}
}
/* z-index keeps the video above the body::after dark overlay */
.video-stage{position:relative;z-index:4;overflow:clip;padding:clamp(40px,6vw,80px) clamp(16px,5vw,64px);background:var(--primary-lightest)}
.video-frame{width:100%;max-width:min(960px,max(480px,calc((100svh - 300px)*16/9)));margin-inline:auto;background:var(--bg-dark);border-radius:clamp(16px,2vw,24px);overflow:hidden;box-shadow:0 30px 60px -24px rgba(13,48,54,.5)} /* 300px = nav + stage padding + control bar, so the whole player fits in one screen */
/* deep teal rather than --bg-dark: the videos open and close on --bg-dark and would blend in */
.video-stage.dark{background:var(--mint-chip-text)}
.video-stage.dark .video-frame{box-shadow:0 0 0 1px rgba(255,255,255,.16),0 30px 60px -20px rgba(0,0,0,.55)}
.video-screen{position:relative;aspect-ratio:16/9}
.video-screen video{display:block;width:100%;height:100%;cursor:pointer}
.video-bar{display:flex;align-items:center;gap:4px;height:52px;padding:0 10px;border-top:1px solid rgba(255,255,255,.14);color:var(--white)}
.video-bar button{display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer;transition:background .2s}
.video-bar button:hover{background:rgba(255,255,255,.14)}
.video-bar input[type=range]{flex:1;min-width:0;min-height:0;height:24px;margin:0 8px;padding:0;border:0;border-radius:4px;appearance:none;-webkit-appearance:none;background:linear-gradient(var(--primary-base),var(--primary-base)) left/var(--p,0%) 5px no-repeat,linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,.28)) center/100% 5px no-repeat;cursor:pointer}
.video-bar input::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:var(--white)}
.video-bar input::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:var(--white)}
.video-bar time{flex:none;min-width:84px;text-align:right;font-size:.82rem;font-variant-numeric:tabular-nums}
.video-frame :is(button,input):focus-visible{outline:3px solid var(--primary-lighter);outline-offset:-3px}
.video-frame [hidden]{display:none}
@media (max-width:599px){.video-bar{gap:0;padding:0 4px}.video-bar input[type=range]{margin:0 4px}.video-bar time{min-width:76px;font-size:.75rem}}
.pain-section{background:var(--bg-dark);padding-block:clamp(80px,10vw,140px);position:relative;z-index:4}
body::after{content:'';position:fixed;inset:0;background:var(--bg-dark);opacity:0;pointer-events:none;transition:opacity .5s ease;z-index:3}
html.dark-nav body::after{opacity:1}
.pain-intro{text-align:center;margin-bottom:clamp(48px,7vw,88px)}
.pain-intro h2{font-size:clamp(2rem,4.2vw,3.6rem);color:var(--white);line-height:1.25;text-wrap:balance}
.pain-intro h2 em{color:var(--primary-lighter);font-style:normal}
.chat-grid{display:grid;gap:40px}
@media (min-width:900px){.chat-grid{grid-template-columns:1fr 1fr;align-items:center}}
.line-thread{background:#E9EEF1;border-radius:24px;padding:20px;display:grid;gap:10px;font-size:var(--s-1)}
.bubble{background:var(--white);border-radius:16px 16px 16px 4px;padding:10px 14px;max-width:88%}
.bubble small{display:block;color:var(--text-muted);font-size:.72rem}
.bubble.me{justify-self:end;background:#C9F2D0;border-radius:16px 16px 4px 16px}
.bubble.fade{opacity:.45}
@keyframes bubbleIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes bubblePop{0%{opacity:0;transform:scale(.82) translateY(10px)}65%{transform:scale(1.07) translateY(0)}100%{opacity:1;transform:scale(1) translateY(0)}}
.line-thread.chat-anim .bubble{opacity:0}
.line-thread.chat-anim.started .bubble:nth-child(1){animation:bubbleIn .4s .1s ease forwards}
.line-thread.chat-anim.started .bubble:nth-child(2){animation:bubbleIn .4s .6s ease forwards}
.line-thread.chat-anim.started .bubble:nth-child(3){animation:bubbleIn .4s 1.1s ease forwards}
.line-thread.chat-anim.started .bubble:nth-child(4){animation:bubbleIn .4s 1.6s ease forwards}
.line-thread.chat-anim.started .bubble.me{animation:bubblePop .55s 2.2s cubic-bezier(.34,1.56,.64,1) forwards}
.pains{list-style:none;margin:0;padding:0;display:grid;gap:22px}
.pains li{display:grid;grid-template-columns:44px 1fr;gap:14px;align-items:start}
.pains .ic{width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.1);display:grid;place-items:center;color:var(--primary-lighter)}
.pains h3{font-size:var(--s1);color:var(--white)}
.pains p{color:rgba(255,255,255,.65)}
.quote{margin-top:30px;padding:20px 22px;border-radius:18px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);font-size:var(--s1);color:rgba(255,255,255,.9);font-weight:500}
.quote cite{display:block;margin-top:8px;font:400 var(--s-1) var(--f-body);color:rgba(255,255,255,.45)}
.quote-note{display:block;margin-top:6px;font:400 .72rem/1.5 var(--f-body);color:rgba(255,255,255,.3)}
/* sec-head inside pain-section */
.pain-section .sec-head .eyebrow{color:var(--primary-lighter)}
.pain-section .sec-head .h2{color:var(--white)}
.case-band{background:var(--primary-palest)}
.uc-tabs-wrap{margin-bottom:28px;overflow-x:auto;-ms-overflow-style:none;scrollbar-width:none;display:flex;justify-content:center}
.uc-tabs-wrap::-webkit-scrollbar{display:none}
.uc-tabs-nav{display:inline-flex;gap:6px;padding:4px;border-radius:999px;background:var(--mint-chip);white-space:nowrap}
.uc-tab-btn{padding:8px 20px;border:0;border-radius:999px;background:var(--white);color:var(--primary-darker);font:600 var(--s-1) var(--f-body);cursor:pointer;white-space:nowrap;transition:background .15s,color .15s;min-height:36px}
.uc-tab-btn[aria-selected="true"]{background:var(--bg-dark);color:var(--white)}
.uc-tab-btn:focus-visible{outline:2px solid var(--primary-base);outline-offset:2px}
.case-panel{display:grid;gap:32px;background:var(--white);border-radius:24px;padding:clamp(20px,4vw,44px);box-shadow:0 24px 50px -34px rgba(13,48,54,.3)}.case-panel[hidden]{display:none}
.case-panel.uc-out{opacity:0;transition:opacity .2s ease}
.case-panel.uc-in{animation:ucFadeIn .25s ease}
@keyframes ucFadeIn{from{opacity:0}to{opacity:1}}
@media (min-width:940px){.case-panel{gap:56px}}
.case-story{display:grid;gap:14px;align-content:start;min-width:0;text-align:center;justify-items:center}
.case-for{font-size:var(--s-1);color:var(--primary-darker);font-weight:600}
.case-story h3{font-size:var(--s2);color:var(--primary-darker)}
.case-story>p:not(.case-for):not(.case-value){color:var(--text-muted)}
.case-ex{display:grid;gap:4px;padding:16px 18px;border-radius:16px;border:1px dashed var(--primary-lighter);background:var(--page)}
.case-ex-label{font-size:.72rem;font-weight:600;letter-spacing:.06em;color:var(--tips-text)}
.case-ex strong{font-size:var(--s0);color:var(--bg-dark)}
.case-ex small{font-size:.8rem;color:var(--text-dark)}
.case-ex p{font-size:.85rem;color:var(--text-muted)}
.case-value{font-size:var(--s-1);font-weight:600;color:var(--primary-darker);border-left:3px solid var(--primary-base);padding-left:12px;margin-top:4px}
.ticks{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:10px}
.ticks li{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:start;color:var(--bg-dark)}
.ticks li::before{content:"";flex:none;width:16px;height:16px;border-radius:50%;background:var(--primary-base) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4.5 8.2l2.3 2.3 4.7-4.8' stroke='white' stroke-width='1.8' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat;margin-top:3px}
.ticks li strong{display:block;font-size:var(--s-1);margin-bottom:1px}
.ticks li small{display:block;font-size:.8rem;color:var(--text-muted);font-weight:400}
.uc-visual{background:var(--white);border:1px solid var(--bg-gray);border-radius:20px;padding:18px;min-width:0;width:100%;max-width:400px;margin-inline:auto;justify-self:center;box-shadow:0 12px 32px -12px rgba(13,48,54,.18);align-self:start}
.uc-mock-bar{display:flex;align-items:center;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--bg-gray);margin-bottom:14px}
.uc-mock-bar .dot{width:8px;height:8px;border-radius:50%;background:var(--bg-gray)}
.uc-mock-title{font-size:.82rem;font-weight:700;color:var(--bg-dark);flex:1}
.uc-mock-badge{font-size:.68rem;padding:2px 10px;border-radius:999px;background:var(--primary-palest);color:var(--primary-darker);font-weight:600}
.uc-task-row{display:flex;align-items:flex-start;gap:10px;padding:9px 0;border-bottom:1px solid var(--bg-gray)}
.uc-task-row:last-child{border-bottom:0;padding-bottom:0}
.uc-task-num{width:20px;height:20px;border-radius:50%;background:var(--primary-palest);color:var(--primary-darker);font-size:.68rem;font-weight:700;display:grid;place-items:center;flex:none;margin-top:1px}
.uc-task-label{font-size:.8rem;color:var(--bg-dark);flex:1}
.uc-task-label small{display:block;color:var(--text-muted);font-size:.7rem;margin-top:2px}
.uc-task-prog{font-size:.7rem;color:var(--text-muted);white-space:nowrap;text-align:right}
.uc-task-prog b{color:var(--primary-darker);display:block;font-size:.8rem}
.uc-checkin-card{border:1px solid var(--bg-gray);border-radius:12px;padding:12px;margin-bottom:8px}
.uc-checkin-card:last-child{margin-bottom:0}
.uc-checkin-meta{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.uc-avatar{width:26px;height:26px;border-radius:50%;background:var(--primary-palest);display:grid;place-items:center;font:700 .68rem var(--f-body);color:var(--primary-darker);flex:none;overflow:hidden;object-fit:cover}
.uc-avatar img{width:26px;height:26px;border-radius:50%;object-fit:cover;object-position:top;display:block}
.uc-checkin-name{font-size:.78rem;font-weight:600;color:var(--bg-dark)}
.uc-checkin-date{font-size:.68rem;color:var(--text-muted);margin-left:auto}
.uc-checkin-text{font-size:.76rem;color:var(--text-dark);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.5}
.uc-checkin-tag{display:inline-block;font-size:.66rem;padding:2px 8px;border-radius:999px;background:var(--mint-chip);color:var(--mint-chip-text);margin-top:5px}
.uc-stage-row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--bg-gray)}
.uc-stage-row:last-child{border-bottom:0;padding-bottom:0}
.uc-stage-dot{width:10px;height:10px;border-radius:50%;flex:none}
.uc-stage-dot.done{background:var(--primary-base)}
.uc-stage-dot.now{background:var(--logo-orange,#FF6E0B)}
.uc-stage-dot.pending{background:var(--bg-gray)}
.uc-stage-label{font-size:.8rem;color:var(--bg-dark);flex:1}
.uc-stage-label small{display:block;color:var(--text-muted);font-size:.7rem}
.uc-stage-status{font-size:.7rem;font-weight:600}
.uc-stage-status.done{color:var(--primary-darker)}
.uc-stage-status.now{color:#FF6E0B}
.uc-stage-status.pending{color:var(--text-muted)}
.features{display:grid;gap:clamp(104px,12vw,168px)}
.feature{display:grid;gap:32px;align-items:center}
@media (min-width:940px){.feature{grid-template-columns:1fr 1.1fr;gap:72px}.feature.flip .copy{order:2}}
.feature .copy{display:grid;gap:14px;min-width:0}
.feature h3{font-size:var(--s2);color:var(--primary-darker)}
.feature .copy>p{color:var(--text-muted);max-width:32em}
.q-tag{display:inline-block;width:fit-content;font-size:var(--s-1);padding:4px 14px;border-radius:999px;background:var(--mint-chip);color:var(--mint-chip-text);font-weight:600}
.mock{background:var(--white);border:1px solid var(--bg-gray);border-radius:20px;padding:20px;min-width:0;box-shadow:0 24px 50px -34px rgba(13,48,54,.3)}
.mood{display:grid;gap:8px}
.mood div{display:grid;grid-template-columns:4.5em 2em 1fr;gap:8px;align-items:center;font-size:.8rem}
.mood span.bar{height:8px;border-radius:8px;background:var(--heat-empty);overflow:hidden}
.mood span.bar i{display:block;height:100%;background:var(--primary-base);border-radius:8px}
.hours{display:flex;align-items:flex-end;gap:8px;height:110px;padding-top:16px}
.hours div{flex:1;display:grid;justify-items:center;gap:4px;font-size:.68rem;color:var(--text-muted)}
.hours i{width:100%;max-width:28px;background:var(--primary-base);border-radius:6px 6px 2px 2px}
.tags{display:flex;flex-wrap:wrap;gap:6px}
.tags span{font-size:.75rem;padding:3px 10px;border-radius:999px;background:var(--mint-chip);color:var(--mint-chip-text)}
.ss{display:grid;gap:12px;font-size:.78rem}
.ss-head{display:flex;align-items:center;justify-content:space-between}
.ss-head strong{font-size:.85rem;color:var(--bg-dark)}
.ss-x{width:22px;height:22px;border-radius:50%;border:1px solid var(--bg-gray);display:grid;place-items:center;color:var(--text-muted);font-size:.8rem;line-height:1}
.ss-tabs{display:flex;flex-wrap:wrap;gap:6px}
.ss-tabs span{font-size:.7rem;padding:3px 10px;border-radius:999px;border:1px solid var(--bg-gray);color:var(--text-dark)}
.ss-tabs span.on{background:var(--primary-base);border-color:var(--primary-base);color:var(--white);font-weight:600}
.ss-field{display:grid;gap:4px;min-width:0}
.ss-label{font-size:.72rem;font-weight:700;color:var(--bg-dark)}
.ss-input{border:1px solid var(--bg-gray);border-radius:8px;padding:6px 10px;color:var(--bg-dark);font-size:.74rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ss-area{white-space:normal;line-height:1.6;min-height:56px}
.ss-date::after{content:"";display:inline-block;width:10px;height:10px;margin-left:10px;border:1.5px solid var(--text-muted);border-radius:2px;vertical-align:-1px}
.ss-select{position:relative;padding-right:24px}
.ss-select::after{content:"";position:absolute;right:10px;top:50%;width:6px;height:6px;border-right:1.5px solid var(--text-muted);border-bottom:1.5px solid var(--text-muted);transform:translateY(-70%) rotate(45deg)}
.ss-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}
.ss-limit{display:flex;align-items:center;gap:6px}
.ss-limit .ss-input{flex:1}
.ss-muted{background:var(--very-light-gray);color:var(--light-gray)}
.ss-chip{font-size:.66rem;font-weight:600;padding:3px 8px;border-radius:999px;background:var(--primary-base);color:var(--white);flex:none}
.fb{display:grid;gap:10px;font-size:.8rem}
.fb-badge{justify-self:start;font-size:.68rem;font-weight:600;padding:2px 10px;border-radius:999px;background:var(--primary-palest);color:var(--primary-darker)}
.fb-top{display:grid;gap:4px;padding-bottom:10px;border-bottom:1px solid var(--bg-gray)}
.fb-top strong{font-size:.9rem;color:var(--bg-dark)}
.fb-top p{font-size:.72rem;color:var(--text-muted);line-height:1.6}
.fb-privacy{font-size:.7rem;line-height:1.6;padding:8px 10px;border-radius:10px;background:#FFF8EC;border:1px solid #F5DDB0;color:#7A5410}
.fb-field{display:grid;gap:5px}
.fb-q-title{font-size:.76rem;font-weight:600;color:var(--bg-dark)}
.fb-q-title em{font-style:normal;color:#C0392B;margin-left:3px}
.fb-stars{display:flex;flex-wrap:wrap;gap:6px}
.fb-stars span{font-size:.66rem;letter-spacing:1px;color:#E0A43A;padding:3px 9px;border:1px solid var(--bg-gray);border-radius:999px}
.fb-stars span.on{border-color:var(--primary-base);background:var(--primary-palest)}
.fb-input{font-size:.72rem;color:var(--light-gray);border:1px solid var(--bg-gray);border-radius:8px;padding:6px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fb-input.fb-filled{color:var(--text-dark);white-space:normal;line-height:1.6}
.fb-submit{justify-self:start;font-size:.74rem;font-weight:600;color:var(--white);background:var(--primary-darker);padding:6px 16px;border-radius:999px;margin-top:2px}
.split{display:grid;gap:14px}
@media (min-width:520px){.split{grid-template-columns:1.25fr 1fr}}
.card-lite{border:1px solid var(--bg-gray);border-radius:14px;padding:14px;min-width:0}
.card-lite h4{margin:0 0 2px;font-size:.85rem}
.card-lite small{display:block;font-size:.72rem;color:var(--text-muted);margin-bottom:10px}
.pill-tabs{display:inline-flex;padding:4px;border-radius:999px;background:var(--mint-chip);gap:4px}
.pill-tabs button{min-height:36px;padding:0 18px;border:0;border-radius:999px;background:transparent;color:var(--mint-chip-text);font:600 var(--s-1) var(--f-body);cursor:pointer}
.pill-tabs button[aria-selected="true"]{background:var(--bg-dark);color:var(--white)}
.focus-hint{font-size:.8rem;color:var(--text-muted);margin:12px 0}
.tbl-wrap{overflow-x:auto;border:1px solid var(--bg-gray);border-radius:14px}
.tbl{border-collapse:collapse;width:100%;min-width:520px;font-size:.8rem}
.tbl th,.tbl td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--bg-gray);white-space:nowrap}
.tbl tr:last-child td{border-bottom:0}
.tbl th{font-weight:500;color:var(--text-muted);background:var(--very-light-gray)}
.tbl .link{color:var(--primary-darker);text-decoration:underline;text-underline-offset:3px}
.tbl .days{color:var(--tips-text);font-weight:600}
.tbl .moment{white-space:normal;min-width:180px}
.mini-btn{font:600 .72rem var(--f-body);padding:5px 12px;border-radius:999px;border:1px solid var(--primary-base);background:var(--white);color:var(--primary-darker)}
.mini-btn.solid{background:var(--primary-base);color:var(--white)}
.compose{margin-top:14px;border:1px solid var(--bg-gray);border-radius:14px;padding:14px;background:var(--page);display:grid;gap:8px}
.compose .to{font-size:.82rem;font-weight:600}
.compose .tpl{display:flex;gap:6px;flex-wrap:wrap;font-size:.72rem}
.compose .tpl span{padding:3px 10px;border-radius:999px;border:1px solid var(--bg-gray);background:var(--white);color:var(--text-muted)}
.compose .tpl span.on{border-color:var(--primary-base);color:var(--primary-darker)}
.compose p{font-size:.82rem;background:var(--white);border:1px solid var(--bg-gray);border-radius:10px;padding:10px 12px}
.stance{background:var(--bg-dark);color:var(--white);border-radius:32px;padding:clamp(32px,5vw,64px);display:grid;gap:36px}
@media (min-width:900px){.stance{grid-template-columns:1fr 1.1fr;align-items:center}}
.stance .h2{color:var(--white)}
.stance p{color:#C4D6D8}
.stance .eyebrow{color:var(--primary-lighter)}
.nots{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
.nots div{border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:14px 16px;font-size:var(--s-1)}
.nots s{color:#8FA8AB;text-decoration-thickness:1.5px}
.nots b{display:block;color:var(--white);font-weight:600;margin-top:4px}
.pilot{display:grid;gap:40px}
@media (min-width:920px){.pilot{grid-template-columns:1fr 1fr;align-items:start}}
.plist{list-style:none;padding:0;margin:24px 0 0;display:grid;gap:18px}
.plist li{display:grid;grid-template-columns:64px 1fr;gap:14px;align-items:baseline}
.plist .k{font-size:.8rem;font-weight:700;color:var(--primary-base)}
form{background:var(--white);border:1px solid var(--bg-gray);border-radius:24px;padding:clamp(20px,3vw,32px);display:grid;gap:16px;box-shadow:0 24px 50px -34px rgba(13,48,54,.3)}
label{display:grid;gap:6px;font-size:var(--s-1);font-weight:500;color:var(--bg-dark)}
input,select,textarea{font:400 var(--s0) var(--f-body);color:var(--bg-dark);background:var(--white);border:1px solid var(--bg-gray);border-radius:12px;padding:10px 14px;min-height:48px;width:100%}
textarea{min-height:96px;resize:vertical}
.checks{border:0;margin:0;padding:0;display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))}
.checks legend{padding:0;margin-bottom:6px;font-size:var(--s-1);font-weight:500;color:var(--bg-dark)}
.checks label{display:flex;align-items:center;gap:10px;font-weight:400;min-height:44px;padding:0 12px;border:1px solid var(--bg-gray);border-radius:12px;cursor:pointer}
.checks label:has(input:checked){border-color:var(--primary-base);background:var(--primary-palest)}
.checks input{width:18px;height:18px;min-height:0;padding:0;margin:0;accent-color:var(--primary-base);flex:none}
input:focus,select:focus,textarea:focus{outline:2px solid var(--primary-base);outline-offset:0;border-color:var(--primary-base)}
.hint{font-weight:400;color:var(--text-muted);font-size:.78rem}
.nowrap{display:inline-block}
.form-msg{font-size:var(--s-1);padding:12px 14px;border-radius:12px;background:var(--primary-palest);color:var(--primary-darker)}
.faq{display:grid;gap:10px;max-width:54em;margin-inline:auto}
details{background:var(--white);border:1px solid var(--bg-gray);border-radius:16px;padding:0 22px}
details[open]{border-color:var(--primary-lightest)}
summary{cursor:pointer;list-style:none;padding:18px 0;font-weight:600;color:var(--bg-dark);display:flex;justify-content:space-between;gap:16px;align-items:center;min-height:52px}
summary::-webkit-details-marker{display:none}
summary::after{content:"";flex:none;width:24px;height:24px;border-radius:50%;background:var(--primary-palest) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M8 10l4 4 4-4' stroke='%230D7A77' stroke-width='2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E") center/18px no-repeat;transition:transform .3s}
details[open] summary::after{transform:rotate(180deg)}
.faq-body{overflow:hidden;height:0}
.faq-body>p{padding-bottom:20px;margin:0;color:var(--text-muted)}
.closing{position:relative;overflow:hidden;background:linear-gradient(180deg,var(--page),#DDF3F6)}
.closing .wrap{display:grid;gap:22px;justify-items:center;text-align:center}
.closing h2{font-size:var(--s3);color:var(--primary-darker);max-width:18em}
.page-cta{background:var(--white);text-align:center}
.page-cta .wrap{display:grid;gap:16px;justify-items:center;padding-block:clamp(56px,7vw,96px)}
footer{background:#1A3A40;color:rgba(255,255,255,.7);padding-block:48px 80px;font-size:var(--s-1)}
@media(min-width:760px){footer{padding-bottom:48px}}
footer .wrap{max-width:1200px;margin-inline:auto;padding-inline:clamp(16px,5vw,48px)}
.ft-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:32px}
.ft-logo{width:142px;display:block;margin-bottom:8px}
.ft-tagline{color:rgba(255,255,255,.8);font-size:.875rem}
.ft-cols{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-bottom:32px}
@media(min-width:760px){.ft-cols{grid-template-columns:1fr 1fr 1fr}}
.ft-col-title{color:#7DD3CA;font-size:1rem;margin-bottom:12px}
.ft-col a{display:block;color:rgba(255,255,255,.7);text-decoration:none;margin-bottom:8px;transition:color .2s}
.ft-col a:hover{color:#16B9B3}
.ft-newsletter input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:8px 14px;color:#fff;font-size:.875rem;margin-bottom:10px;outline:none}
.ft-newsletter input::placeholder{color:rgba(255,255,255,.5)}
.ft-newsletter button{width:100%;background:#FFA10B;color:#fff;border:none;border-radius:8px;padding:10px;font-size:.875rem;font-weight:600;cursor:pointer}
.ft-social{margin-bottom:32px}
.ft-social-title{color:#7DD3CA;font-size:1rem;margin-bottom:12px}
.ft-social-links{display:flex;gap:16px}
.ft-social-links img{width:36px;height:35px}
.ft-copy{text-align:center;color:#8AA8AD;font-size:.8rem}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
@keyframes fadeUp{from{opacity:0;transform:translateY(32px)}to{opacity:1;transform:translateY(0)}}
.reveal{opacity:0;transform:translateY(32px)}
.reveal.visible{animation:fadeUp .6s cubic-bezier(.22,.61,.36,1) forwards}
</style>

</head>
<body>

<header class="nav">
  <div class="wrap">
    <a class="nav-logo" href="/dev/mock-preview/daodao-landing#home" aria-label="島島阿學 首頁"><img src="/assets/landing-page/logo-simple.svg" alt="島島阿學" width="150" height="44"></a>
    <nav class="nav-links" aria-label="主要導覽">
      <a href="/dev/mock-preview/lighthouse" aria-current="page">島島燈塔</a>
      <a href="/dev/mock-preview/daodao-landing#training">培訓與平台客製</a>
      <a href="/dev/mock-preview/daodao-landing#plans">方案</a>
      <a class="login-link" href="https://app.daodao.so/auth/login">登入</a>
    </nav>
  </div>
</header>
<div data-page="home">
<main>
  <div class="hero">
    <div class="hero-shapes" aria-hidden="true">
      <img src="/assets/landing-page/bg-desktop.svg" alt="" width="1440" height="640">
    </div>
    <div class="wrap">
      <div class="hero-copy">
        <p class="eyebrow"><strong>島島燈塔</strong><span><span aria-hidden="true">｜</span>給講師、教練與引導者</span></p>
        <h1>讓專業陪伴<span>延續到日常</span></h1>
        <div class="cta-row">
          <a class="btn btn-orange btn-huge" href="#pilot" data-goto="home#pilot">申請免費試用</a>
          <span class="cta-note">Beta 期間，島島專人協助</span>
        </div>
      </div>
      <div class="hero-visual">
        <div class="hv-avatars" aria-hidden="true">
          <div class="hv-av hv-teacher"><img src="/assets/landing-page/teacher.webp" alt="導師" width="92" height="92"><div class="hv-teacher-bubble"><span style="display:block;font-size:.65rem;color:var(--text-muted);margin-bottom:3px">導師</span>不用一直翻訊息，也能清楚看見<br>每位參與者的進度和近況！</div></div>
          <div class="hv-av hv-s1"><img src="/assets/landing-page/person-1.webp" alt="參與者" width="60" height="60"></div>
          <div class="hv-av hv-s2"><img src="/assets/landing-page/person-2.webp" alt="參與者" width="60" height="60"></div>
          <div class="hv-av hv-s3"><img src="/assets/landing-page/person-3.webp" alt="參與者" width="60" height="60"></div>
        </div>
        <div class="frame hero-quote" role="img" aria-label="學員紀錄示意">
          <div class="frame-top"><strong>信念改寫陪跑營 · 第 3 梯</strong></div>
          <div class="hq-body">
            <div class="uc-checkin-meta"><span class="uc-avatar">安</span><span class="uc-checkin-name">小安</span><span class="uc-checkin-date">今天</span></div>
            <p class="hq-text">「今天主管問我意見，我第一次沒先說『不好意思』。」</p>
          </div>
          <div style="padding:0 22px 16px;font-size:.72rem;color:var(--light-gray)">使用情境示意</div>
        </div>
      </div>
    </div>
  </div>
  <div class="video-stage">
    <div class="video-frame">
      <div class="video-screen">
        <video muted playsinline preload="none" poster="/assets/landing-page/lighthouse-intro.jpg" aria-label="燈塔介紹影片">
          <source src="/assets/landing-page/lighthouse-intro.mp4" type="video/mp4">
        </video>
      </div>
      <div class="video-bar">
        <button type="button" class="vb-toggle" aria-label="播放"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="i-play" d="M7 4l13 8-13 8z" fill="currentColor"/><path class="i-pause" hidden d="M8 5v14M16 5v14" stroke-width="4"/><path class="i-replay" hidden d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg></button>
        <input type="range" min="0" max="100" value="0" step="any" aria-label="影片進度">
        <time>0:00</time>
        <button type="button" class="vb-sound" aria-label="開啟聲音"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path class="i-muted" d="m22 9-6 6M16 9l6 6"/><path class="i-sound" hidden d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>
        <button type="button" class="vb-full" aria-label="全螢幕"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg></button>
      </div>
    </div>
  </div>
  <nav class="product-links" aria-label="島島燈塔頁內導覽">
    <a href="#cases" data-page-link="home" data-goto="home#cases">解決方案</a>
    <a href="#tutorial" data-page-link="tutorial">功能介紹</a>
  </nav>
<section id="pain-section" class="pain-section" aria-labelledby="p-title">
    <div class="wrap">
      <div class="pain-intro"><h2>你也常遇到這些狀況嗎？</h2></div>
    <div class="chat-grid">
      <div>
        <div class="sec-head"><p class="eyebrow">現在的陪跑日常</p><h2 id="p-title" class="h2">學員紀錄總是難以追蹤</h2></div>
        <div class="line-thread chat-anim" aria-label="LINE 群組對話示意">
          <div class="bubble fade"><small>小安 · 週一 22:41</small>Day 3 覺察：今天注意到我在會議裡又先道歉了…</div>
          <div class="bubble fade"><small>宇 · 週一 23:02</small>（貼圖）</div>
          <div class="bubble fade"><small>婷 · 週二 07:15</small>早安大家！今天也要加油</div>
          <div class="bubble"><small>涵 · 週二 12:30</small>老師，我昨天的覺察有傳在上面，不知道你有沒有看到？</div>
          <div class="bubble me"><small>你 · 週二 21:10</small>有！我往上滑找一下</div>
        </div>
      </div>
      <div>
        <ul class="pains">
          <li><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h6"/></svg></span><div><h3>學員紀錄難找</h3><p>對話一多，上週誰寫了什麼、你回了什麼，就只能往上滑。重要的學員紀錄被聊天沖掉，回饋也難接續。</p></div></li>
          <li><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span><div><h3>回饋難接續</h3><p>每次對話前，你想了解參與者的近況，卻要在不同地方翻找：LINE 群、自己的筆記，有時直接問對方。</p></div></li>
          <li><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></span><div><h3>近況不易掌握</h3><p>好一陣子沒有動靜的參與者，你不確定他是怎麼了。紀錄的數量看不出全貌，但也沒有其他依據。</p></div></li>
        </ul>
        <blockquote class="quote">「課程結束，我鼓勵大家分享，但在 LINE 群組實在不好追蹤。」<cite>一位帶高敏內耗陪跑營的生命教練<span class="quote-note">情境示例</span></cite></blockquote>
      </div>
    </div>
    <div class="reveal" style="margin-top:48px;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;border-top:1px solid rgba(255,255,255,.12);text-align:center">
      <p style="font-size:clamp(2rem,4.2vw,3.6rem);font-weight:700;color:var(--white);line-height:1.25;margin:0 0 12px">在這裡，你可以完整關注每個參與者的行動</p>
      <p style="font-size:1.1rem;color:rgba(255,255,255,.55);line-height:1.6;margin:0">不只看見誰完成了任務，也能留意誰暫時停下腳步</p>
    </div>
    </div>
  </section>
  <section class="pillars" aria-labelledby="v-title">
    <div class="shape-bg" aria-hidden="true">
      <!-- circle teal — left edge -->
      <div class="sh" style="width:280px;height:280px;left:-60px;top:50%;transform:translateY(-50%);animation:shFloat1 8s ease-in-out infinite">
        <svg viewBox="0 0 212 212" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="106" cy="106" r="106" fill="#16B9B3"/></svg>
      </div>
      <!-- clipped-circle orange — right edge, lower -->
      <div class="sh" style="width:260px;height:258px;right:-80px;bottom:10%;opacity:0.2;animation:shFloat2 10s ease-in-out infinite">
        <svg viewBox="0 0 212 211" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M202.036 211H106C47.4583 211 0 163.766 0 105.5C0 47.2344 47.4583 0 106 0C164.542 0 212 47.2344 212 105.5V201.083C212 206.56 207.539 211 202.036 211Z" fill="#FF6E0B"/></svg>
      </div>
      <!-- speech-bubble — right of title -->
      <div class="sh" style="width:180px;height:121px;right:12%;top:22%;animation:shFloat3 9s 1s ease-in-out infinite">
        <svg viewBox="0 0 260 175" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M193.53 0C230.215 4.05998e-06 259.999 29.8999 259.999 66.7295C259.999 103.558 230.215 133.457 193.53 133.457H108.513C108.335 133.726 108.12 133.983 107.863 134.221C96.0973 145.105 73.7555 165.774 65.2812 173.615C64.695 174.159 63.844 174.302 63.1084 173.979C62.3845 173.658 61.9025 172.932 61.9023 172.131V133.3C27.3436 130.941 8.38303e-05 102.017 0 66.7295C0 29.9 29.7829 0.000263456 66.4678 0H193.53Z" fill="#FFA10B"/></svg>
      </div>
      <!-- hexagon cyan — right edge bottom -->
      <div class="sh" style="width:200px;height:228px;right:-60px;bottom:-40px;animation:shFloat4 11s 0.5s ease-in-out infinite">
        <svg viewBox="0 0 197 225" fill="none" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M94.513 1.06805C96.985 -0.356045 100.028 -0.355954 102.5 1.06828L192.994 53.2075C195.473 54.6356 197 57.2786 197 60.1392V164.393C197 167.254 195.473 169.896 192.994 171.325L102.5 223.466C100.028 224.891 96.9849 224.891 94.5128 223.466L4.00643 171.324C1.5276 169.896 0 167.253 0 164.393V60.1396C0 57.2787 1.52766 54.6356 4.00657 53.2076L94.513 1.06805Z" fill="#4BE8FF"/></svg>
      </div>
      <!-- semi-circle yellow — bottom left -->
      <div class="sh" style="width:260px;height:134px;left:8%;bottom:-50px;animation:shFloat5 12s 2s ease-in-out infinite">
        <svg viewBox="0 0 268 138" fill="none" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M267.262 129.973C267.507 134.384 263.901 137.973 259.483 137.973H7.79054C3.37226 137.973 -0.232875 134.384 0.0118151 129.973C4.03177 57.4971 62.3189 0 133.637 0C204.955 0 263.242 57.4971 267.262 129.973Z" fill="#F9E41C"/></svg>
      </div>
    </div>
    <div class="wrap">
      <div class="sec-head center"><p class="eyebrow">為每一段用心的陪跑，提供剛剛好的支持</p><h2 id="v-title" class="h2">從看見進展，到持續陪伴</h2></div>
      <div class="pillar-grid">
        <div class="pillar"><span class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="13" height="18" rx="2"/><path d="M4 7h3M4 12h3M4 17h3M10 8h5M10 12h5"/></svg></span><h3>找得到紀錄</h3><p>學員紀錄與心得集中在同一處，想找誰寫了什麼，一下就找到。</p></div>
        <div class="pillar"><span class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h10v7H8l-4 3z"/><path d="M14 8h6v8l-3-2h-6v-3"/></svg></span><h3>接得上回饋</h3><p>會談前，翻到對方上次的練習，接著聊這次試得如何。</p></div>
        <div class="pillar"><span class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 19v-4M12 19V10M18 19V5"/></svg></span><h3>看得見參與</h3><p>一眼看出誰持續前進、誰停了一陣子，知道該先關心誰。</p></div>
      </div>
    </div>
  </section>
  <section id="cases" class="case-band" aria-labelledby="uc-title">
    <div class="wrap">
      <div class="sec-head center"><h2 id="uc-title" class="h2">不只帶領學習，更陪伴實踐發生</h2><p class="lede">從實作課程、團體陪跑到工作坊後續行動，讓每一種學習活動，都能延續課堂之外的成長。</p></div>
      <div class="uc-tabs-wrap">
        <div class="uc-tabs-nav" role="tablist" aria-label="使用案例頁籤">
          <button class="uc-tab-btn" id="uc-tab-1" role="tab" aria-selected="true" aria-controls="uc-panel-1">班制實作課程</button>
          <button class="uc-tab-btn" id="uc-tab-2" role="tab" aria-selected="false" aria-controls="uc-panel-2">團體教練與陪跑計畫</button>
          <button class="uc-tab-btn" id="uc-tab-3" role="tab" aria-selected="false" aria-controls="uc-panel-3">工作坊後續實踐計畫</button>
        </div>
      </div>
      <!-- Panel 1 -->
      <div class="case-panel" id="uc-panel-1" role="tabpanel" aria-labelledby="uc-tab-1">
        <div class="case-story">
          <p class="case-for">實作班・訓練營・企業包班</p>
          <h3>讓每一堂課的學習，都能累積成看得見的成果</h3>
        </div>
        <div class="uc-visual" aria-hidden="true">
          <div class="case-ex" style="margin-bottom:14px"><span class="case-ex-label">情境範例</span><strong>21 天 AI 工作應用實作班</strong></div>
          <div class="uc-mock-bar"><span class="dot"></span><span class="dot"></span><span class="uc-mock-title">近期學員紀錄</span><span class="uc-mock-badge">本週 14 人留下紀錄</span></div>
          <div class="uc-checkin-card"><div class="uc-checkin-meta"><span class="uc-avatar">安</span><span class="uc-checkin-name">小安</span><span class="uc-checkin-date">昨天</span></div><p class="uc-checkin-text">試著用 AI 幫我整理每週工作回顧，節省了將近一個小時，但發現提示詞還要再調整。</p><span class="uc-checkin-tag">#提示詞練習</span></div>
        </div>
      </div>
      <!-- Panel 2 -->
      <div class="case-panel" id="uc-panel-2" role="tabpanel" aria-labelledby="uc-tab-2" hidden>
        <div class="case-story">
          <p class="case-for">團體教練・學習陪跑・成長計畫</p>
          <h3>每一次會談之間，也能持續陪伴參與者前進</h3>
        </div>
        <div class="uc-visual" aria-hidden="true">
          <div class="case-ex" style="margin-bottom:14px"><span class="case-ex-label">情境範例</span><strong>8 週專業成長陪跑計畫</strong></div>
          <div class="uc-mock-bar"><span class="dot"></span><span class="dot"></span><span class="uc-mock-title">近期學員紀錄</span><span class="uc-mock-badge">本週 5 人留下紀錄</span></div>
          <div class="uc-checkin-card"><div class="uc-checkin-meta"><span class="uc-avatar">吉</span><span class="uc-checkin-name">百事大吉</span><span class="uc-checkin-date">2 天前</span></div><p class="uc-checkin-text">這週終於開口跟主管說了，沒想到比預期順利。還是很緊張，但說完感覺鬆了一口氣。</p><span class="uc-checkin-tag">#職場溝通</span></div>
        </div>
      </div>
      <!-- Panel 3 -->
      <div class="case-panel" id="uc-panel-3" role="tabpanel" aria-labelledby="uc-tab-3" hidden>
        <div class="case-story">
          <p class="case-for">企業內訓・主題工作坊・培訓活動</p>
          <h3>工作坊結束後，才是學習真正開始的地方</h3>
        </div>
        <div class="uc-visual" aria-hidden="true">
          <div class="case-ex" style="margin-bottom:14px"><span class="case-ex-label">情境範例</span><strong>AI 工具應用工作坊 ＋ 4 週實踐</strong></div>
          <div class="uc-mock-bar"><span class="dot"></span><span class="dot"></span><span class="uc-mock-title">近期學員紀錄</span><span class="uc-mock-badge">本週 19 人留下紀錄</span></div>
          <div class="uc-checkin-card"><div class="uc-checkin-meta"><span class="uc-avatar">雅</span><span class="uc-checkin-name">雅婷</span><span class="uc-checkin-date">昨天</span></div><p class="uc-checkin-text">工作坊學的提示詞架構終於在開會前用上了，整理出一份摘要給老闆看，省了很多來回確認。</p><span class="uc-checkin-tag">#職場應用</span></div>
        </div>
      </div>
    </div>
  </section>
  <section aria-labelledby="s-title">
    <div class="wrap"><div class="stance"><div style="display:grid;gap:14px"><p class="eyebrow">我們的堅持</p><h2 id="s-title" class="h2">觀察，而不是比較</h2></div><div class="nots"><div><s>排行榜</s><b>每個人照自己的節奏走</b></div><div><s>連續天數</s><b>斷了不用重來</b></div><div><s>掉隊、風險標籤</s><b>只寫「距離上次紀錄 4 天」</b></div><div><s>活躍度分數</s><b>只顯示人數，不顯示百分比</b></div></div></div></div>
  </section>
  <section id="pilot" class="white-band" aria-labelledby="pi-title">
    <div class="wrap pilot">
      <div>
        <div class="sec-head" style="margin-bottom:0"><p class="eyebrow">免費試用方案</p><h2 id="pi-title" class="h2"><span class="nowrap">Beta 期間免費試用，</span><span class="nowrap">島島專人協助</span></h2><p class="lede">適合正在籌備下一梯團體陪跑的導師與教練。本季名額有限，試用期間不收費；正式收費前會提前通知。</p></div>
        <ul class="plist"><li><span class="k">開始前</span><div>島島團隊協助你完成設定</div></li><li><span class="k">陪跑中</span><div>整梯免費試用，遇到卡關直接找島島</div></li><li><span class="k">結業後</span><div>一起回顧這一梯，聽你說哪裡要改</div></li></ul>
        <img src="/assets/landing-page/staircase.svg" alt="" aria-hidden="true" style="width:75%;margin:24px auto 0;display:block">
      </div>
      <form id="pilot-form" novalidate>
        <label for="f-name"><span>你的名字或品牌 <span class="hint">必填</span></span><input id="f-name" name="name" autocomplete="name" required></label>
        <label for="f-email"><span>Email <span class="hint">必填</span></span><input id="f-email" name="email" type="email" autocomplete="email" required></label>
        <label for="f-site"><span>網站或社群媒體 <span class="hint">選填</span></span><input id="f-site" name="site" type="url" placeholder="個人網站、Threads 或 IG 完整網址"></label>
        <fieldset class="checks"><legend>你的角色 <span class="hint">必填，可複選</span></legend>
          <label><input type="checkbox" name="role" value="Mentor／導師">Mentor／導師</label>
          <label><input type="checkbox" name="role" value="Coach／教練">Coach／教練</label>
          <label><input type="checkbox" name="role" value="講師／老師">講師／老師</label>
          <label><input type="checkbox" name="role" value="Facilitator／引導者">Facilitator／引導者</label>
          <label><input type="checkbox" name="role" value="顧問">顧問</label>
          <label><input type="checkbox" name="role" value="其他">其他</label>
        </fieldset>
        <label for="f-note"><span>想先讓我們知道的事 <span class="hint">選填</span></span><textarea id="f-note" name="note"></textarea></label>
        <button class="btn btn-orange btn-huge" type="submit">申請免費試用</button>
        <p class="form-msg" id="form-msg" hidden role="status"></p>
      </form>
    </div>
  </section>
  <section aria-labelledby="q-title">
    <div class="wrap">
      <div class="sec-head center"><h2 id="q-title" class="h2">常見問題</h2></div>
      <div class="faq">
        <details><summary>參與者的學員紀錄，誰看得到？</summary><div class="faq-body"><p>學員紀錄只在這個場次裡流通，導師與教練、以及共同管理者可以在燈塔看到全部學員紀錄。場次要不要出現在探索頁面、要不要開放邀請連結，都由你決定。</p></div></details>
        <details><summary>他們還能繼續用 LINE 嗎？</summary><div class="faq-body"><p>完全沒問題。很多導師在開始時讓 LINE 群繼續放公告，學員紀錄和回饋放進燈塔，慢慢熟悉之後再調整。</p></div></details>
        <details><summary>參與者需要另外註冊嗎？</summary><div class="faq-body"><p>需要一個島島帳號。收到邀請信或點邀請連結就能加入，加入後自動進到聊天室。</p></div></details>
        <details><summary>怎麼收費？</summary><div class="faq-body"><p>試用期間整梯免費，由島島團隊協助設定。正式方案確定後會在開始收費前先通知你。</p></div></details>
      </div>
    </div>
  </section>
  <section class="closing" aria-labelledby="end-title">
    <div class="wrap">
      <h2 id="end-title">為你接下來服務，點亮一座燈塔</h2>
      <div class="cta-row" style="margin-top:4px;justify-content:center">
        <a class="btn btn-orange btn-huge" data-goto="home#pilot" href="#">申請免費試用</a>
        <a class="btn btn-outline btn-huge" href="#tutorial">看看使用方式</a>
      </div>
    </div>
  </section>
</main>
</div>
<div data-page="tutorial" hidden>
<main>
  <nav class="product-links" aria-label="島島燈塔頁內導覽">
    <a href="#cases" data-page-link="home" data-goto="home#cases">解決方案</a>
    <a href="#tutorial" data-page-link="tutorial">功能介紹</a>
  </nav>
  <div class="video-stage dark">
    <div class="video-frame">
      <div class="video-screen">
        <video muted playsinline preload="none" poster="/assets/landing-page/lighthouse-cohort-detail.jpg" aria-label="燈塔梯次細節影片">
          <source src="/assets/landing-page/lighthouse-cohort-detail.mp4" type="video/mp4">
        </video>
      </div>
      <div class="video-bar">
        <button type="button" class="vb-toggle" aria-label="播放"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="i-play" d="M7 4l13 8-13 8z" fill="currentColor"/><path class="i-pause" hidden d="M8 5v14M16 5v14" stroke-width="4"/><path class="i-replay" hidden d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg></button>
        <input type="range" min="0" max="100" value="0" step="any" aria-label="影片進度">
        <time>0:00</time>
        <button type="button" class="vb-sound" aria-label="開啟聲音"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path class="i-muted" d="m22 9-6 6M16 9l6 6"/><path class="i-sound" hidden d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>
        <button type="button" class="vb-full" aria-label="全螢幕"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg></button>
      </div>
    </div>
  </div>
  <section aria-labelledby="feat-title">
    <div class="wrap">
      <div class="sec-head"><p class="eyebrow">燈塔管理</p><h2 id="feat-title" class="h2">看見一群人如何持續往前</h2><p class="lede" style="max-width:36em">燈塔是給導師、教練、講師等專業帶領者的專屬後台。從職涯諮詢、陪跑到工作坊，你可以在課程或會談之間持續支持學員。</p></div>
      <div class="features">
        <!-- 場次設定 -->
        <div class="feature" data-k="setup">
          <div class="copy">
            <p class="q-tag">場次設定</p>
            <h3>幾分鐘就能開好一個場次</h3>
            <p>填好名稱、簡介與日期，設定人數上限和互動方式，就能開始邀請參與者。</p>
          </div>
          <div class="mock ss" aria-hidden="true">
            <div class="ss-head"><strong>場次設定</strong><span class="ss-x">×</span></div>
            <div class="ss-tabs"><span class="on">基本資訊</span><span>連結實踐模板</span><span>場次活動主頁</span><span>隱私</span><span>報名設定</span></div>
            <div class="ss-field"><span class="ss-label">場次名稱</span><div class="ss-input">顯化有用嗎？把新年願望變成一場實驗</div></div>
            <div class="ss-field"><span class="ss-label">簡介</span><div class="ss-input ss-area">新的一年又要來囉，這時候當然最適合來寫下明年想達成的目標。我們會用 PACT（出自 Anne-Laure Le Cunff《Tiny Experiments》），把一個願望寫成 3 週的小實驗</div></div>
            <div class="ss-grid">
              <div class="ss-field"><span class="ss-label">開始日期</span><div class="ss-input ss-date">29/12/2026</div></div>
              <div class="ss-field"><span class="ss-label">結束日期</span><div class="ss-input ss-date">19/01/2027</div></div>
              <div class="ss-field"><span class="ss-label">加入截止時間</span><div class="ss-input ss-date">28/12/2026</div></div>
              <div class="ss-field"><span class="ss-label">人數上限</span><div class="ss-limit"><div class="ss-input ss-muted">不限</div><span class="ss-chip">不限</span></div></div>
            </div>
            <div class="ss-field"><span class="ss-label">互動方式</span><div class="ss-input ss-select">線上同步、線上非同步</div></div>
          </div>
        </div>
        <!-- 名單 -->
        <div class="feature flip" data-k="roster">
          <div class="copy">
            <p class="q-tag">名單</p>
            <h3>誰已經加入了？</h3>
            <p>貼上 Email 名單就能寄出邀請，也能查看誰還在等候確認。</p>
          </div>
          <div class="mock" aria-hidden="true">
            <div class="split">
              <div class="card-lite">
                <h4>邀請成員</h4>
                <div style="background:var(--page);border:1px solid var(--bg-gray);border-radius:10px;padding:10px;font-size:.72rem;color:var(--text-muted);margin-bottom:10px;line-height:1.9">an.chen@example.com<br>yuting.w@example.com<br>sya.lin@example.com</div>
                <div style="font-size:.7rem;color:var(--text-muted);margin-bottom:8px">上傳名單前請確認已取得當事人同意，邀請信只用於本場次。</div>
                <div style="margin-bottom:10px"><span class="mini-btn solid">預覽名單</span></div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;border:1px solid var(--bg-gray);border-radius:8px;margin-bottom:6px"><span style="font-size:.78rem;color:var(--bg-dark)">小安・10/02 加入</span><span style="font-size:.7rem;font-weight:600;color:var(--primary-darker);background:var(--primary-palest);padding:2px 8px;border-radius:999px">已加入</span></div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;border:1px solid var(--bg-gray);border-radius:8px"><span style="font-size:.78rem;color:var(--bg-dark)">yuting.w@…</span><span style="font-size:.7rem;font-weight:600;color:#E65100;background:#FFF3E0;padding:2px 8px;border-radius:999px">待確認</span></div>
              </div>
              <div class="card-lite" style="background:var(--primary-palest)">
                <h4>邀請連結</h4>
                <div style="border:2px dashed #c0d6d5;border-radius:10px;padding:16px;margin:8px 0;display:grid;place-items:center;gap:6px;background:#f7fbfb">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#6aacaa" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h.01M14 17h3M17 14v3M20 17v3M20 14h.01"/></svg>
                  <span style="font-size:.7rem;color:#6aacaa;font-weight:500">QR Code</span>
                </div>
                <button type="button" style="width:100%;padding:8px;border:2px solid var(--primary-base);border-radius:999px;background:transparent;color:var(--primary-darker);font:600 .78rem var(--f-body);cursor:pointer">複製連結</button>
                <div style="display:flex;flex-direction:column;align-items:stretch;gap:8px;margin-top:10px"><span class="mini-btn" style="text-align:center">重置加入連結</span><span style="font:600 .72rem var(--f-body);padding:5px 8px;color:var(--text-muted);text-align:center">暫停加入</span></div>
              </div>
            </div>
          </div>
        </div>
        <!-- 探索活動課程 -->
        <div class="feature" data-k="explore">
          <div class="copy">
            <p class="q-tag">探索活動課程</p>
            <h3>讓更多人找到你的活動課程</h3>
            <p>想公開招生時，可以把活動刊登在島島，訪客不用登入就能瀏覽。</p>
          </div>
          <div class="mock" aria-hidden="true" style="padding:0;overflow:hidden">
            <div style="padding:14px 16px;border-bottom:1px solid var(--bg-gray);display:flex;align-items:center;justify-content:space-between"><span style="font-size:.85rem;font-weight:700;color:var(--bg-dark)">探索活動課程</span><span style="font-size:.72rem;color:var(--text-muted)">島民自己發起的活動與課程</span></div>
            <div style="padding:12px 14px">
              <div style="display:flex;align-items:center;gap:8px;padding:7px 12px;border:1px solid var(--bg-gray);border-radius:999px;margin-bottom:10px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="8" stroke="#A0AEC0" stroke-width="2"/><path d="M21 21l-4.35-4.35" stroke="#A0AEC0" stroke-width="2" stroke-linecap="round"/></svg><span style="font-size:.78rem;color:var(--text-muted)">搜尋活動名稱、介紹或發起人</span></div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"><span style="padding:4px 12px;border-radius:999px;background:var(--primary-base);color:white;font-size:.72rem;font-weight:600">全部</span><span style="padding:4px 12px;border-radius:999px;background:var(--bg-gray);color:var(--text-muted);font-size:.72rem">開放報名</span><span style="padding:4px 12px;border-radius:999px;background:var(--bg-gray);color:var(--text-muted);font-size:.72rem">進行中</span><span style="padding:4px 12px;border-radius:999px;background:var(--bg-gray);color:var(--text-muted);font-size:.72rem">已結束</span><span style="padding:4px 12px;border-radius:999px;background:var(--bg-gray);color:var(--text-muted);font-size:.72rem">免費</span><span style="padding:4px 12px;border-radius:999px;background:var(--bg-gray);color:var(--text-muted);font-size:.72rem">付費</span></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <div style="border:1px solid var(--bg-gray);border-radius:12px;overflow:hidden">
                  <div style="background:repeating-linear-gradient(45deg,#E0F5F4,#E0F5F4 4px,#C5EBE9 4px,#C5EBE9 8px);padding:8px 10px;display:flex;align-items:center;justify-content:space-between"><span style="font-size:.66rem;font-weight:700;color:var(--primary-darker);background:white;padding:2px 7px;border-radius:999px">開放報名</span><span style="font-size:.66rem;color:var(--primary-darker)">3 個主題實踐</span></div>
                  <div style="padding:10px"><div style="font-size:.8rem;font-weight:700;color:var(--bg-dark);margin-bottom:3px">信念改寫陪跑營・第 4 梯</div><div style="font-size:.7rem;color:var(--text-muted);margin-bottom:6px">21 天，每天一個小練習</div><div style="display:flex;align-items:center;justify-content:space-between"><span style="display:flex;align-items:center;gap:4px"><span style="width:14px;height:14px;border-radius:50%;background:#FFF3E0;display:inline-block"></span><span style="font-size:.7rem;color:var(--text-muted)">依婷</span></span><span style="font-size:.75rem;font-weight:700;color:var(--primary-darker)">NT$1,800</span></div></div>
                </div>
                <div style="border:1px solid var(--bg-gray);border-radius:12px;overflow:hidden">
                  <div style="background:repeating-linear-gradient(45deg,#FFF9E0,#FFF9E0 4px,#FFF0B3 4px,#FFF0B3 8px);padding:8px 10px;display:flex;align-items:center;justify-content:space-between"><span style="font-size:.66rem;font-weight:700;color:#92680A;background:white;padding:2px 7px;border-radius:999px">進行中</span><span style="font-size:.66rem;color:#92680A">1 個主題實踐</span></div>
                  <div style="padding:10px"><div style="font-size:.8rem;font-weight:700;color:var(--bg-dark);margin-bottom:3px">7 日自我覺察打卡</div><div style="font-size:.7rem;color:var(--text-muted);margin-bottom:6px">每天花五分鐘，寫下一個讓你停下來的瞬間。</div><div style="display:flex;align-items:center;justify-content:space-between"><span style="font-size:.7rem;color:var(--text-muted)">家睿・24 位島民</span><span style="font-size:.75rem;font-weight:600;color:var(--primary-darker)">免費</span></div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <!-- 群組聊天 -->
        <div class="feature flip" data-k="chat">
          <div class="copy">
            <p class="q-tag">群組聊天</p>
            <h3>每一個場次都有自己的聊天室</h3>
            <p>參與者加入活動就會進入聊天室，重要公告可以置頂。</p>
          </div>
          <div class="mock" aria-hidden="true" style="padding:0;overflow:hidden">
            <div style="display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--bg-gray)">
              <div style="width:32px;height:32px;border-radius:8px;background:var(--primary-palest);display:grid;place-items:center;font:700 .75rem var(--f-body);color:var(--primary-darker)">信</div>
              <div style="flex:1;min-width:0"><div style="font-size:.85rem;font-weight:700;color:var(--bg-dark)">信念改寫陪跑營・第 3 梯</div></div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
              <div style="display:flex;gap:-4px"><span style="width:22px;height:22px;border-radius:50%;background:var(--primary-palest);border:2px solid white;font-size:.6rem;display:grid;place-items:center;color:var(--primary-darker);font-weight:700">安</span><span style="width:22px;height:22px;border-radius:50%;background:#FFF3E0;border:2px solid white;font-size:.6rem;display:grid;place-items:center;color:#E65100;font-weight:700;margin-left:-6px">涵</span><span style="width:22px;height:22px;border-radius:50%;background:#E8F5E9;border:2px solid white;font-size:.6rem;display:grid;place-items:center;color:#2E7D32;font-weight:700;margin-left:-6px">宇</span><span style="width:22px;height:22px;border-radius:50%;background:#EDE7F6;border:2px solid white;font-size:.6rem;display:grid;place-items:center;color:#4527A0;font-weight:700;margin-left:-6px">18</span></div>
            </div>
            <div style="padding:12px 14px;background:#F9F5E8;border-bottom:1px solid var(--bg-gray);display:flex;align-items:center;gap:8px"><span style="color:#E65100;font-size:.75rem">📌</span><span style="font-size:.75rem;color:var(--bg-dark)"><b>依婷</b>　週四晚上 8 點直播，主題是「說不的練習」</span></div>
            <div style="padding:14px;display:grid;gap:10px">
              <div style="text-align:center;font-size:.7rem;color:var(--text-muted)">10 月 22 日 週四</div>
              <div style="text-align:center;font-size:.7rem;color:var(--text-muted)">岑 加入了聊天室</div>
              <div>
                <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:4px">小安</div>
                <div style="background:var(--white);border:1px solid var(--bg-gray);border-radius:12px 12px 12px 4px;padding:9px 12px;font-size:.8rem;color:var(--bg-dark);display:inline-block;max-width:88%">今天主管問我意見，我第一次沒先說「不好意思」</div>
                <div style="margin-top:4px"><span style="font-size:.7rem;background:var(--white);border:1px solid var(--bg-gray);border-radius:999px;padding:2px 8px;color:var(--text-muted)">♥ 6</span></div>
              </div>
              <div style="display:flex;justify-content:flex-end">
                <div style="background:#16B9B3;border-radius:12px 12px 4px 12px;padding:9px 12px;font-size:.8rem;color:white;max-width:88%"><div style="font-size:.7rem;opacity:.8;margin-bottom:3px">小安：今天主管問我意見…</div>這一步很不容易！記得那時身體的感覺嗎？</div>
              </div>
            </div>
            <div style="padding:10px 14px;border-top:1px solid var(--bg-gray);display:flex;align-items:center;gap:8px"><span style="flex:1;font-size:.8rem;color:var(--text-muted)">說點什麼，島民都在</span><div style="width:30px;height:30px;border-radius:50%;background:var(--primary-palest);display:grid;place-items:center"><svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z" stroke="#16B9B3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>
          </div>
        </div>
        <!-- 儀表板 -->
        <div class="feature" data-k="dashboard">
          <div class="copy">
            <p class="q-tag">儀表板</p>
            <h3>學員的近況如何？</h3>
            <p>藉由學員打卡紀錄了解他們的近況，提供最適合的協助及回覆。</p>
          </div>
          <div class="mock" aria-hidden="true">
            <div class="split">
              <div class="card-lite">
                <h4>情緒分佈</h4><small>打卡時情緒分佈</small>
                <div class="mood">
                  <div><span>不錯</span><span>24</span><span class="bar"><i style="width:78%"></i></span></div>
                  <div><span>普通</span><span>17</span><span class="bar"><i style="width:55%"></i></span></div>
                  <div><span>開心</span><span>14</span><span class="bar"><i style="width:45%"></i></span></div>
                  <div><span>受挫</span><span>9</span><span class="bar"><i style="width:29%"></i></span></div>
                </div>
              </div>
              <div class="card-lite">
                <h4>打卡標籤分佈</h4><small>打卡中最常出現的標籤</small>
                <div class="tags" style="margin-top:8px">
                  <span>界線</span><span>不敢拒絕</span><span>原生家庭</span><span>身體感受</span><span>職場</span><span>自我對話</span>
                </div>
              </div>
            </div>
            <div style="margin-top:16px">
              <div style="font-size:.78rem;color:var(--text-muted);margin-bottom:4px">打卡時段（Asia/Taipei）　偏好在哪些時段打卡（24 小時制）</div>
              <svg viewBox="0 0 400 130" width="100%" role="img" aria-label="打卡時段折線圖" style="display:block;margin-top:8px">
                <path d="M25 77.5L75 65.8L125 71.7L175 83.3L225 54.2L275 42.5L325 25L375 60V100H25Z" fill="var(--primary-palest)"/>
                <polyline points="25,77.5 75,65.8 125,71.7 175,83.3 225,54.2 275,42.5 325,25 375,60" fill="none" stroke="var(--primary-base)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                <g fill="var(--primary-base)"><circle cx="25" cy="77.5" r="3.5"/><circle cx="75" cy="65.8" r="3.5"/><circle cx="125" cy="71.7" r="3.5"/><circle cx="175" cy="83.3" r="3.5"/><circle cx="225" cy="54.2" r="3.5"/><circle cx="275" cy="42.5" r="3.5"/><circle cx="325" cy="25" r="3.5"/><circle cx="375" cy="60" r="3.5"/></g>
                <g font-size="11" fill="var(--text-muted)" text-anchor="middle" font-family="var(--f-body)">
                  <text x="25" y="66">3</text><text x="75" y="54">5</text><text x="125" y="60">4</text><text x="175" y="72">2</text><text x="225" y="43">7</text><text x="275" y="31">9</text><text x="325" y="14">12</text><text x="375" y="49">6</text>
                  <text x="25" y="120">07</text><text x="75" y="120">09</text><text x="125" y="120">12</text><text x="175" y="120">15</text><text x="225" y="120">18</text><text x="275" y="120">20</text><text x="325" y="120">21</text><text x="375" y="120">22</text>
                </g>
              </svg>
            </div>
          </div>
        </div>
        <!-- 開發中：MCP -->
        <div class="feature flip" data-k="mcp">
          <div class="copy">
            <p class="q-tag">開發中</p>
            <h3>用習慣的 AI 工具查詢</h3>
            <p>我們正在測試 MCP 串接，可以直接從你慣用的 AI 工具建立編輯和詢問你在燈塔內的課程及學生資訊。</p>
          </div>
          <div class="mock" aria-hidden="true" style="display:grid;gap:10px">
            <div style="justify-self:end;background:var(--primary-base);color:var(--white);border-radius:12px 12px 4px 12px;padding:9px 12px;font-size:.8rem;max-width:88%">信念改寫陪跑營第 3 梯，這週誰還沒打卡？</div>
            <div style="justify-self:start;background:var(--white);border:1px solid var(--bg-gray);border-radius:12px 12px 12px 4px;padding:9px 12px;font-size:.8rem;color:var(--bg-dark);max-width:88%">有 2 位參與者這週還沒打卡：晴（距離上次打卡 4 天）、庭（距離上次打卡 6 天）。</div>
            <div style="font-size:.72rem;color:var(--light-gray)">使用情境示意</div>
          </div>
        </div>
        <!-- 回饋問卷 -->
        <div class="feature" data-k="feedback">
          <div class="copy">
            <p class="q-tag">回饋問卷</p>
            <h3>活動結束後自動發送回饋問卷</h3>
            <p>場次一結束，燈塔就會自動寄出回饋問卷，不用另外做表單。你看得到誰已經填寫，回答則匿名彙整，參與者更願意說出真實想法。</p>
          </div>
          <div class="mock fb" aria-hidden="true">
            <span class="fb-badge">場次結束時自動寄出</span>
            <div class="fb-top"><strong>信念改寫陪跑營・第 3 梯 回饋</strong><p>謝謝你的參與！歡迎分享你的感受與建議，作為之後規劃的參考。</p></div>
            <p class="fb-privacy"><b>填答與隱私：</b>回答不會連結到姓名或帳號。</p>
            <div class="fb-field"><span class="fb-q-title">整體來說，這個場次符合你的期待嗎？<em>*</em></span><div class="fb-stars"><span>★</span><span>★★</span><span>★★★</span><span class="on">★★★★</span><span>★★★★★</span></div></div>
            <div class="fb-field"><span class="fb-q-title">有哪些環節或互動讓你印象最深？它對你有什麼影響？</span><div class="fb-input fb-filled">「說不的練習」那週，第一次發現拒絕也可以很溫柔。</div></div>
            <div class="fb-field"><span class="fb-q-title">有什麼你希望可以調整的地方？</span><div class="fb-input">分享你的想法…</div></div>
            <div class="fb-field"><span class="fb-q-title">還有其他建議或想法，歡迎讓我們知道</span><div class="fb-input">分享你的想法…</div></div>
            <span class="fb-submit">提交問卷</span>
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="page-cta">
    <div class="wrap">
      <h2 class="h2" style="margin-bottom:12px">現在免費試用燈塔</h2>
      <p class="lede" style="margin-inline:auto;text-align:center">島島團隊協助設定</p>
      <div class="cta-row" style="justify-content:center;margin-top:28px">
        <a class="btn btn-orange btn-huge" data-goto="home#pilot" href="#">申請免費試用</a>
      </div>
    </div>
  </section>
</main>
</div>
<footer>
    <div class="wrap">
      <div class="ft-top">
        <div>
          <img class="ft-logo" src="/assets/landing-page/logo-simple-white.svg" alt="島島阿學 Logo">
          <p class="ft-tagline">Where personal growth meets collective wisdom!</p>
        </div>
      </div>
      <div class="ft-cols">
        <div class="ft-col">
          <p class="ft-col-title">關於我們</p>
          <a href="#">關於島島</a>
          <a href="#">願景</a>
          <a href="#">使命</a>
        </div>
        <div class="ft-col">
          <p class="ft-col-title">資源</p>
          <a href="#">學習資源</a>
          <a href="#">學習馬拉松</a>
          <a href="#">隱私政策</a>
          <a href="#">服務條款</a>
          <a href="#">智慧財產權</a>
        </div>
        <div class="ft-col ft-newsletter">
          <p class="ft-col-title">訂閱電子報</p>
          <input type="text" placeholder="輸入您的名稱">
          <input type="email" placeholder="輸入您的Email">
          <button type="button">訂閱 →</button>
        </div>
      </div>
      <div class="ft-social">
        <p class="ft-social-title">追蹤島島</p>
        <div class="ft-social-links">
          <a href="#"><img src="/assets/landing-page/icon-Instagram.svg" alt="Instagram"></a>
          <a href="#"><img src="/assets/landing-page/icon-Facebook.svg" alt="Facebook"></a>
        </div>
      </div>
      <p class="ft-copy">島島阿學 © 2022 - 2026</p>
    </div>
  </footer>
<script>
(()=>{
  function showPage(page){
    document.querySelectorAll('[data-page]').forEach(el=>{el.hidden=el.dataset.page!==page});
    document.querySelectorAll('.product-links a[data-page-link]').forEach(a=>{a.setAttribute('aria-current',a.dataset.pageLink===page?'page':'false')});
    window.scrollTo({top:0,behavior:'instant'});
    setTimeout(initReveal,30);
  }
  function getPage(){return location.hash.slice(1)==='tutorial'?'tutorial':'home'}
  window.addEventListener('hashchange',()=>showPage(getPage()));
  showPage(getPage());
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-goto]');
    if(!el) return;
    e.preventDefault();
    const [page,anchor]=el.dataset.goto.split('#');
    const p=page||'home';
    const alreadyOnPage=getPage()===p;
    location.hash=p==='home'?'':p;
    if(alreadyOnPage&&!anchor){window.scrollTo({top:0,behavior:'smooth'});return;}
    showPage(p);
    if(anchor) setTimeout(()=>document.getElementById(anchor)?.scrollIntoView({behavior:'smooth'}),60);
  });
  const tabs=[document.getElementById('t-enc'),document.getElementById('t-cel')];
  tabs.forEach(t=>t?.addEventListener('click',()=>{tabs.forEach(o=>{if(!o)return;const on=o===t;o.setAttribute('aria-selected',String(on));const p=document.getElementById(o.getAttribute('aria-controls'));if(p)p.hidden=!on})}));
  const ucTabs=document.querySelectorAll('.uc-tab-btn');
  let ucBusy=false;
  ucTabs.forEach(btn=>btn.addEventListener('click',()=>{
    if(ucBusy||btn.getAttribute('aria-selected')==='true')return;
    const cur=[...ucTabs].find(b=>b.getAttribute('aria-selected')==='true');
    const from=cur&&document.getElementById(cur.getAttribute('aria-controls'));
    const to=document.getElementById(btn.getAttribute('aria-controls'));
    ucTabs.forEach(b=>b.setAttribute('aria-selected',String(b===btn)));
    const show=()=>{if(from){from.hidden=true;from.classList.remove('uc-out')}if(to){to.classList.remove('uc-in');to.hidden=false;void to.offsetWidth;to.classList.add('uc-in')}ucBusy=false};
    if(!from)return show();
    ucBusy=true;from.classList.add('uc-out');setTimeout(show,200);
  }));
  document.querySelectorAll('.uc-tabs-nav').forEach(nav=>{nav.addEventListener('keydown',e=>{const btns=[...nav.querySelectorAll('.uc-tab-btn')];const idx=btns.indexOf(document.activeElement);if(e.key==='ArrowRight'&&idx<btns.length-1)btns[idx+1].focus();else if(e.key==='ArrowLeft'&&idx>0)btns[idx-1].focus()})});
  // scroll reveal
  function initReveal(){
    const revealTargets=[
      '.hero .hero-copy','.hero .hero-visual',
      '.pillars .sec-head','.pillars .pillar',
      '.pain-intro',
      '.daily-band .daily-col',
      '.case-band .sec-head','.case-band .uc-tabs-wrap','.case-band .case-panel:not([hidden])',
      '.stance',
      '#pilot .wrap > *',
      '.faq',
      '.features .feature',
      '.tutorial-hero',
      '.page-cta','.closing .cta-wrap',
      'section[aria-labelledby="feat-title"] .sec-head','section[aria-labelledby="feat-title"] .feature',
      'section[aria-labelledby="q-title"] .faq',
      'footer'
    ];
    const els=[];
    revealTargets.forEach(sel=>{document.querySelectorAll(sel).forEach(el=>{if(!el.classList.contains('reveal')&&!el.closest('[hidden]')){el.classList.add('reveal');els.push(el)}})});
    document.querySelectorAll('.reveal:not(.visible)').forEach(el=>{if(!els.includes(el)&&!el.closest('[hidden]'))els.push(el)});
    if(!('IntersectionObserver' in window)){els.forEach(el=>{el.classList.add('visible')});return}
    const io=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}})},{threshold:0.1,rootMargin:'0px 0px -40px 0px'});
    els.forEach((el,i)=>{el.style.animationDelay=(i*0.04)+'s';io.observe(el)});
  }
  // FAQ smooth open/close animation
  document.querySelectorAll('.faq details').forEach(det=>{
    det.addEventListener('click',e=>{
      if(!e.target.closest('summary')) return;
      e.preventDefault();
      const body=det.querySelector('.faq-body');
      if(!body) return;
      const tr='height .3s ease';
      if(det.open){
        // closing: read scrollHeight (may be auto), set px, reflow, animate to 0
        body.style.transition='none';
        body.style.height=body.scrollHeight+'px';
        void body.offsetHeight;
        body.style.transition=tr;
        body.style.height='0px';
        setTimeout(()=>{det.removeAttribute('open');body.style.height='';body.style.transition='';},320);
      } else {
        // opening: open, set height 0, force reflow, animate to full height, then auto
        det.setAttribute('open','');
        body.style.transition='none';
        body.style.height='0px';
        void body.offsetHeight;
        body.style.transition=tr;
        body.style.height=body.scrollHeight+'px';
        setTimeout(()=>{body.style.height='auto';body.style.transition='';},320);
      }
    });
  });
  initReveal();
  // intro videos: play muted while in view, offer replay when finished
  const reduceMotion=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  document.querySelectorAll('.video-frame').forEach(box=>{
    const $=sel=>box.querySelector(sel);
    const video=$('video'),toggle=$('.vb-toggle'),seek=$('input'),time=$('time'),sound=$('.vb-sound');
    let pausedByUser=reduceMotion;
    const icon=(sel,on)=>$(sel).toggleAttribute('hidden',!on);
    const sync=()=>{
      icon('.i-play',video.paused&&!video.ended);icon('.i-pause',!video.paused&&!video.ended);icon('.i-replay',video.ended);
      toggle.setAttribute('aria-label',video.ended?'重播':video.paused?'播放':'暫停');
      const total=video.duration||0;
      if(total) seek.max=total;
      seek.value=video.currentTime;
      seek.style.setProperty('--p',(total?video.currentTime/total*100:0)+'%');
      time.textContent=total?clock(video.currentTime)+' / '+clock(total):'0:00';
      seek.setAttribute('aria-valuetext',time.textContent);
    };
    // a blocked autoplay leaves the bar showing its play button
    const play=()=>video.play().catch(()=>{});
    const userToggle=()=>{pausedByUser=!video.paused;if(video.paused)play();else video.pause()};
    ['play','pause','ended','timeupdate','loadedmetadata','seeked'].forEach(ev=>video.addEventListener(ev,sync));
    [video,toggle].forEach(el=>el.addEventListener('click',userToggle));
    seek.addEventListener('input',()=>{video.currentTime=Number(seek.value)});
    sound.addEventListener('click',()=>{video.muted=!video.muted});
    video.addEventListener('volumechange',()=>{
      icon('.i-muted',video.muted);icon('.i-sound',!video.muted);
      sound.setAttribute('aria-label',video.muted?'開啟聲音':'關閉聲音');
    });
    // iPhone Safari only supports fullscreen through webkitEnterFullscreen
    $('.vb-full').addEventListener('click',()=>{if(video.requestFullscreen)video.requestFullscreen();else video.webkitEnterFullscreen?.()});
    if(!('IntersectionObserver' in window)) return;
    const io=new IntersectionObserver(entries=>{
      if(!entries.at(-1).isIntersecting) video.pause();
      else if(!pausedByUser&&!video.ended) play();
    },{threshold:0.4});
    pageReady.then(()=>io.observe(box));
  });
  // dark navbar when pain section is visible
  const painEl=document.getElementById('pain-section');
  if(painEl&&'IntersectionObserver' in window){
    const darkIO=new IntersectionObserver(entries=>{entries.forEach(e=>{document.documentElement.classList.toggle('dark-nav',e.isIntersecting)})},{threshold:0.15});
    darkIO.observe(painEl);
  }
  const chatEl=document.querySelector('.chat-anim');
  if(chatEl&&'IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('started');io.unobserve(e.target)}})},{threshold:0.35});
    io.observe(chatEl);
  } else if(chatEl) chatEl.classList.add('started');
  const form=document.getElementById('pilot-form'),msg=document.getElementById('form-msg');
  // Static exports can be served on multiple hosts. Only the live site collects real applications.
  const host=location.hostname;
  const base=['daodao.so','www.daodao.so'].includes(host)
    ? 'https://server.daodao.so/api/v1/surveys/public/960b9b13-4745-4a30-bdeb-b1aebe1356b0'
    : ['dev.daodao.so','feat.daodao.so','localhost','127.0.0.1'].includes(host)
      ? 'https://server-dev.daodao.so/api/v1/surveys/public/9a847a33-871a-406b-beba-e9a47c69cda1'
      : null;
  function buildAnswers(questions,vals){
    const question=label=>{
      const matches=questions.filter(q=>q.question_text.trim()===label);
      if(matches.length!==1) throw new Error('Survey question mismatch');
      return matches[0];
    };
    const role=question('你的角色');
    const ids=vals.roles.map(value=>{
      const option=role.options.find(o=>o.option_text===value);
      if(!option) throw new Error('Survey option mismatch');
      return option.id;
    });
    const answers=[['你的名字或品牌',vals.name],['Email',vals.email],['網站或社群媒體',vals.site],['想先讓我們知道的事',vals.note]]
      .filter(([,value])=>value)
      .map(([label,value])=>({question_id:question(label).id,answer_text:value}));
    answers.push({question_id:role.id,selected_option_ids:ids});
    return answers;
  }
  if(form) form.addEventListener('submit',async e=>{
    e.preventDefault();
    const n=document.getElementById('f-name'),em=document.getElementById('f-email');
    const show=t=>{msg.textContent=t;msg.hidden=false};
    if(!n.value.trim()){show('請填寫你的名字或品牌。');n.focus();return}
    if(!em.value.trim()||!em.checkValidity()){show('請填寫正確的 Email。');em.focus();return}
    if(!base){show('此預覽網址未開放申請。');return}
    const vals={name:n.value.trim(),email:em.value.trim(),site:document.getElementById('f-site').value.trim(),note:document.getElementById('f-note').value.trim(),roles:[...form.querySelectorAll('input[name="role"]:checked')].map(i=>i.value)};
    const btn=form.querySelector('button[type="submit"]');
    if(btn.disabled) return;
    if(vals.site&&(!/^https?:\\/\\//i.test(vals.site)||!document.getElementById('f-site').checkValidity())){
      show('請填寫以 https:// 或 http:// 開頭的完整網址。');document.getElementById('f-site').focus();return;
    }
    if(!vals.roles.length){show('請至少選擇一個角色。');form.querySelector('[name="role"]').focus();return}
    btn.disabled=true;show('送出中…');
    try{
      const sr=await fetch(base,{credentials:'omit',cache:'no-store'});
      if(!sr.ok) throw new Error('survey '+sr.status);
      const survey=(await sr.json()).data;
      const answers=buildAnswers(survey.questions||[],vals);
      const r=await fetch(base+'/responses',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({answers})});
      if(r.status===400){show((await r.json()).error?.message||'請檢查填寫內容後再試。');return}
      if(!r.ok||!(await r.json()).success) throw new Error('submit '+r.status);
      form.reset();show('已收到你的申請，島島團隊會用 Email 與你聯繫。');
    }catch(err){
      console.error('Pilot form submit failed:',err);
      show('送出失敗，請稍後再試，或來信 contact@daodao.so。');
    }finally{btn.disabled=false}
  });
})();
</script>
</body></html>`;

export function GET() {
  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
