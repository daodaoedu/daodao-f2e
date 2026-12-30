"use client";

import { getStorage, StorageEnum } from "@daodao/shared/lib/storage";
import { Avatar, AvatarFallback, AvatarImage } from "@daodao/ui/components/avatar";
import { Button } from "@daodao/ui/components/button";
import { MapPin, Moon, Pencil, Sun, TowerControl, Users } from "lucide-react";
import { type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { GuestPreviewContext } from "@/components/layout/with-layout-frame";
import { Contact, OwnerActions } from "./actions";
import { Programmes } from "./activities";
import { type IPortfolio, portfolioView } from "./model";
import styles from "./portfolio.module.css";
import { resolveContact } from "./public-contact";
import { pinRail } from "./rail-position";
import { type IService, Services } from "./services";

interface IContent {
  profile: IPortfolio;
  participation?: ReactNode;
  socialLinks?: ReactNode;
}

type ViewerType =
  | { role: "visitor" }
  | { role: "member"; interactions: ReactNode }
  | {
      role: "owner";
      loadAnonymous: (signal: AbortSignal) => Promise<IContent>;
      saveServices?: (items: IService[]) => Promise<IService[]>;
    };

interface PortfolioProps extends IContent {
  locale: "en" | "zh-TW";
  viewer: ViewerType;
  header?: ReactNode;
}

export function Portfolio(props: PortfolioProps) {
  return (
    <PortfolioSession
      key={JSON.stringify([
        props.profile.identifier,
        props.viewer.role,
        props.locale,
        props.profile.partner,
      ])}
      {...props}
    />
  );
}

function PortfolioSession({ locale, viewer, header, ...initial }: PortfolioProps) {
  const english = locale === "en";
  const [dark, setDark] = useState(false);
  const [retry, setRetry] = useState<IService[] | null>(null);
  const [saved, setSaved] = useState<IService[]>();
  const [preview, setPreview] = useState<"loading" | "error" | IContent>();
  const setGuestPreview = useContext(GuestPreviewContext);
  const previewing = preview !== undefined;
  useLayoutEffect(() => {
    if (!previewing || !setGuestPreview) return;
    setGuestPreview(true);
    return () => setGuestPreview(false);
  }, [previewing, setGuestPreview]);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const pref = getStorage<string>(StorageEnum.ProfileTheme).get();
    setDark(pref === "dark" || (!pref && document.documentElement.classList.contains("dark")));
    return () => request.current?.abort();
  }, []);
  const lightLabel = english ? "Switch to light mode" : "切換為淺色模式";
  const darkLabel = english ? "Switch to dark mode" : "切換為深色模式";
  const themeLabel = dark ? lightLabel : darkLabel;

  async function startPreview() {
    if (viewer.role !== "owner") return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPreview("loading");
    try {
      const result = await viewer.loadAnonymous(controller.signal);
      if (!controller.signal.aborted)
        setPreview(result.profile.identifier === initial.profile.identifier ? result : "error");
    } catch {
      if (!controller.signal.aborted) setPreview("error");
    }
  }

  const owner = viewer.role === "owner" && !preview;
  const saveServices = owner ? viewer.saveServices : undefined;
  const content = typeof preview === "object" ? preview : initial;
  const profile = content.profile;
  const view = portfolioView(profile, owner);
  const settingsHref = `/${locale}/settings/public-info`;
  const upcoming = english ? "Current programmes" : "近期活動";
  const past = english ? "Past programmes" : "過往活動";
  const participation = english ? "My participation" : "我的參與";
  const edit = english ? "Edit profile" : "編輯個人檔案";
  const badge = english ? "Lighthouse partner" : "燈塔夥伴";
  const ready = typeof preview !== "string";
  const showAbout = owner || Boolean(profile.introduction?.trim());
  const navigation = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const nav = navigation.current;
    if (!nav) return;
    const links = Array.from(nav.querySelectorAll("a"));
    const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
    // Multiple short sections can share the same final scroll position.
    let requested = window.location.hash;
    const update = () => {
      const line = nav.getBoundingClientRect().bottom + 48;
      let selected = 0;
      const desktop = window.matchMedia("(min-width:1024px)").matches;
      const end =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      sections.forEach((section, index) => {
        if (!section || (desktop && section.id === "services")) return;
        if (section.getBoundingClientRect().top <= line || end) selected = index;
      });
      const target = links.findIndex((link) => link.hash === requested);
      const top = sections[target]?.getBoundingClientRect().top;
      if (
        top !== undefined &&
        !(desktop && requested === "#services") &&
        end &&
        top >= nav.getBoundingClientRect().bottom - 1 &&
        top < window.innerHeight
      )
        selected = target;
      links.forEach((link, index) => {
        if (index === selected) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };
    const followHash = () => {
      requested = window.location.hash;
      update();
    };
    const followScroll = () => {
      requested = "";
      update();
    };
    const observer = new ResizeObserver(update);
    for (const section of sections) if (section) observer.observe(section);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", followHash);
    window.addEventListener("wheel", followScroll, { passive: true });
    window.addEventListener("touchmove", followScroll, { passive: true });
    window.addEventListener("keydown", followScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("hashchange", followHash);
      window.removeEventListener("wheel", followScroll);
      window.removeEventListener("touchmove", followScroll);
      window.removeEventListener("keydown", followScroll);
    };
  });
  const contactHidden =
    resolveContact(profile.publicEmailStatus, profile.publicEmail).kind === "empty";

  return (
    <div
      className={styles.page}
      data-member={viewer.role !== "visitor" && !previewing}
      data-theme={dark ? "dark" : "light"}
    >
      <header className={styles.bar}>
        {header}
        {!header && (viewer.role === "visitor" || previewing) && (
          <a className={styles.home} href={english ? "/en" : "/"}>
            {english ? "Dao Dao" : "島島阿學"}
          </a>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label={themeLabel}
          title={themeLabel}
          className={styles.control}
          onClick={() => {
            getStorage<string>(StorageEnum.ProfileTheme).set(dark ? "light" : "dark");
            setDark(!dark);
          }}
        >
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </Button>
      </header>
      {preview && (
        <div className={styles.preview}>
          <span>
            {english
              ? "You are previewing your profile as a signed-out visitor."
              : "你正在以未登入訪客的身分預覽個人檔案。"}
          </span>

          <Button
            variant="ghost"
            className={styles.control}
            onClick={() => {
              request.current?.abort();
              setPreview(undefined);
            }}
          >
            {english ? "Exit visitor preview" : "退出訪客預覽"}
          </Button>
        </div>
      )}
      {preview === "loading" && (
        <output className={styles.notice}>
          {english ? "Loading visitor preview…" : "載入訪客預覽中…"}
        </output>
      )}
      {preview === "error" && (
        <p className={styles.notice} role="alert">
          {english ? "Visitor preview unavailable" : "無法載入訪客預覽"}
        </p>
      )}
      <div className={styles.grid}>
        <div className={styles.column}>
          {ready && (
            <>
              <div className={styles.hero}>
                {owner && (
                  <a className={styles.edit} aria-label={edit} title={edit} href={settingsHref}>
                    <Pencil size={18} />
                  </a>
                )}
                <Avatar className={styles.avatar}>
                  <AvatarFallback>{profile.name.slice(0, 1)}</AvatarFallback>
                  <AvatarImage key={profile.photoURL} src={profile.photoURL} alt="" />
                </Avatar>
                <div className={styles.name}>
                  <h1>{profile.name}</h1>
                  {profile.partner && (
                    <span className={styles.badge} role="img" aria-label={badge} title={badge}>
                      <TowerControl aria-hidden size={20} />
                    </span>
                  )}
                  {view.title && <span className={styles.tag}>{view.title}</span>}
                </div>
                <div className={styles.meta}>
                  <span>@{profile.identifier}</span>
                  {profile.location && (
                    <span>
                      <MapPin size={16} />
                      {profile.location}
                    </span>
                  )}
                  {view.connections !== null && (
                    <span>
                      <Users size={16} />
                      {view.connections} {english ? "connections" : "位連結"}
                    </span>
                  )}
                </div>
                {profile.slogan && <strong>{profile.slogan}</strong>}

                {view.past.length > 0 && (
                  <div className={styles.stats}>
                    <span>
                      <b>{view.past.length}</b> {english ? "sessions" : "場活動"}
                    </span>
                    {view.joined !== null && (
                      <span>
                        <b>{view.joined}</b> {english ? "participants" : "人參與"}
                      </span>
                    )}
                  </div>
                )}
                <div className={styles.actions}>
                  {owner && <OwnerActions english={english} onPreview={startPreview} />}
                  {content.socialLinks}
                  {viewer.role === "member" && viewer.interactions}
                </div>
              </div>
              <nav
                ref={navigation}
                className={styles.tabs}
                aria-label={english ? "Profile sections" : "個人檔案導覽"}
              >
                {showAbout && <a href="#overview">{english ? "Overview" : "簡介"}</a>}
                {view.recent.length > 0 && <a href="#recent">{upcoming}</a>}
                {view.showServices && (saveServices || view.services.length > 0) && (
                  <a href="#services" className={styles.servicesTab}>
                    {english ? "My services" : "我的服務"}
                  </a>
                )}
                {view.past.length > 0 && <a href="#past">{past}</a>}
                {content.participation && <a href="#participation">{participation}</a>}
              </nav>
              {showAbout && (
                <section id="overview" className={styles.about}>
                  <h2>{english ? "About me" : "關於我"}</h2>
                  {owner && (
                    <a
                      href={settingsHref}
                      aria-label={english ? "Edit introduction" : "編輯簡介"}
                      className={styles.edit}
                    >
                      <Pencil size={18} />
                    </a>
                  )}
                  {profile.introduction && <p>{profile.introduction}</p>}
                </section>
              )}
              <Programmes locale={locale} items={view.recent} title={upcoming} id="recent" />
              <Programmes locale={locale} items={view.past} title={past} id="past" />
            </>
          )}
          {ready && content.participation && (
            <section id="participation">
              <h2>{participation}</h2>
              {content.participation}
            </section>
          )}
        </div>
        {ready && (!contactHidden || view.showServices) && (
          <aside className={styles.rail} key={String(owner)} ref={pinRail}>
            {saveServices && view.showServices && (
              <section id="services">
                <Services
                  english={english}
                  items={saved ?? initial.profile.services}
                  retry={retry}
                  setRetry={setRetry}
                  onSave={async (items) => {
                    const result = await saveServices(items);
                    setSaved(result);
                    return result;
                  }}
                />
              </section>
            )}
            {ready && !saveServices && view.showServices && (
              <section id="services">
                <Services english={english} items={view.services} />
              </section>
            )}
            {!contactHidden && (
              <div className={styles.contact} data-fixed-contact="">
                <strong>{english ? "Get in touch" : "聯絡我"}</strong>
                <Contact
                  english={english}
                  owner={owner}
                  publicEmailStatus={profile.publicEmailStatus}
                  publicEmail={profile.publicEmail}
                  settingsHref={settingsHref}
                />
              </div>
            )}{" "}
          </aside>
        )}
      </div>
    </div>
  );
}
