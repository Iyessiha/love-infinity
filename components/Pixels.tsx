import Script from 'next/script';
import type { ConfigPixels, CodePerso } from '@/lib/pixels';

/** Découpe un code collé en : scripts (src ou contenu), blocs <noscript>, et le reste du HTML. */
function decouper(html: string) {
  const scripts: { src?: string; contenu?: string }[] = [];
  const noscripts: string[] = [];
  let reste = html.replace(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi, (_, c: string) => { noscripts.push(c); return ''; });
  reste = reste.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_, attrs: string, contenu: string) => {
    const src = /src\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    scripts.push(src ? { src } : { contenu });
    return '';
  });
  reste = reste.trim();
  // Du JavaScript seul (sans aucune balise HTML) doit être exécuté, pas affiché.
  if (reste && !/<[a-z!/]/i.test(reste)) {
    scripts.push({ contenu: reste });
    reste = '';
  }
  return { scripts, noscripts, reste };
}

function CodePersonnalise({ code, index }: { code: CodePerso; index: number }) {
  const { scripts, noscripts, reste } = decouper(code.code);
  return (
    <>
      {scripts.map((s, j) =>
        s.src
          ? <Script key={`s${j}`} id={`perso-${index}-${j}`} src={s.src} strategy="afterInteractive" />
          : <Script key={`s${j}`} id={`perso-${index}-${j}`} strategy="afterInteractive">{s.contenu ?? ''}</Script>,
      )}
      {noscripts.map((n, j) => <noscript key={`n${j}`} dangerouslySetInnerHTML={{ __html: n }} />)}
      {reste && <div style={{ display: 'none' }} dangerouslySetInnerHTML={{ __html: reste }} />}
    </>
  );
}

/** Injecte les pixels de suivi publicitaire configurés dans l'admin (`/admin/pixels`). */
export function Pixels({ config }: { config: ConfigPixels }) {
  const { metaPixelId, tiktokPixelId, googleTagId, snapchatPixelId, pinterestTagId, linkedinPartnerId, xPixelId, microsoftUetId, codesPersonnalises } = config;
  return (
    <>
      {metaPixelId && (
        <>
          <Script id="pixel-meta" strategy="afterInteractive">{`
            !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
            s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaPixelId}');
            fbq('track', 'PageView');
          `}</Script>
          <noscript>
            <img height="1" width="1" style={{ display: 'none' }} alt="" src={`https://www.facebook.com/tr?id=${metaPixelId}&ev=PageView&noscript=1`} />
          </noscript>
        </>
      )}

      {tiktokPixelId && (
        <Script id="pixel-tiktok" strategy="afterInteractive">{`
          !function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];
          ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
          for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
          ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};
          ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=r;
          ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};
          var s=document.createElement("script");s.type="text/javascript";s.async=!0;s.src=r+"?sdkid="+e+"&lib="+t;
          var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(s,a)};
          ttq.load('${tiktokPixelId}');
          ttq.page();
          }(window,document,'ttq');
        `}</Script>
      )}

      {googleTagId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${googleTagId}`} strategy="afterInteractive" />
          <Script id="pixel-google" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${googleTagId}');
          `}</Script>
        </>
      )}

      {snapchatPixelId && (
        <Script id="pixel-snapchat" strategy="afterInteractive">{`
          (function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];var s='script';var r=t.createElement(s);r.async=!0;r.src=n;var u=t.getElementsByTagName(s)[0];u.parentNode.insertBefore(r,u);})(window,document,'https://sc-static.net/scevent.min.js');
          snaptr('init','${snapchatPixelId}');
          snaptr('track','PAGE_VIEW');
        `}</Script>
      )}

      {pinterestTagId && (
        <Script id="pixel-pinterest" strategy="afterInteractive">{`
          !function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");
          pintrk('load','${pinterestTagId}');
          pintrk('page');
        `}</Script>
      )}

      {linkedinPartnerId && (
        <>
          <Script id="pixel-linkedin-init" strategy="afterInteractive">{`
            window._linkedin_partner_id = "${linkedinPartnerId}";
            window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
            window._linkedin_data_partner_ids.push(window._linkedin_partner_id);
          `}</Script>
          <Script id="pixel-linkedin" strategy="afterInteractive">{`
            (function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";s.parentNode.insertBefore(b,s);})(window.lintrk);
          `}</Script>
          <noscript>
            <img height="1" width="1" style={{ display: 'none' }} alt="" src={`https://px.ads.linkedin.com/collect/?pid=${linkedinPartnerId}&fmt=gif`} />
          </noscript>
        </>
      )}

      {xPixelId && (
        <Script id="pixel-x" strategy="afterInteractive">{`
          !function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);},s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
          twq('config','${xPixelId}');
        `}</Script>
      )}

      {microsoftUetId && (
        <Script id="pixel-microsoft" strategy="afterInteractive">{`
          (function(w,d,t,r,u){var f,n,i;w[u]=w[u]||[],f=function(){var o={ti:"${microsoftUetId}"};o.q=w[u],w[u]=new UET(o),w[u].push("pageLoad")},n=d.createElement(t),n.src=r,n.async=1,n.onload=n.onreadystatechange=function(){var s=this.readyState;s&&s!=="loaded"&&s!=="complete"||(f(),n.onload=n.onreadystatechange=null)},i=d.getElementsByTagName(t)[0],i.parentNode.insertBefore(n,i)})(window,document,"script","https://bat.bing.com/bat.js","uetq");
        `}</Script>
      )}

      {codesPersonnalises.map((c, i) => <CodePersonnalise key={`code-${i}`} code={c} index={i} />)}
    </>
  );
}
