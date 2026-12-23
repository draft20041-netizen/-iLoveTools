import type { ContentPageKey, ContentPagesMap } from '../types';

export const CONTENT_PAGE_META: Record<
  ContentPageKey,
  { label: string; path: string; description: string }
> = {
  about: {
    label: 'About Us',
    path: '/about',
    description: 'Detailed company story, mission, privacy architecture, and tool philosophy.',
  },
  privacy: {
    label: 'Privacy Policy',
    path: '/privacy-policy',
    description: 'How files, URLs, analytics, ads, and user privacy are handled.',
  },
  terms: {
    label: 'Terms of Service',
    path: '/terms-of-service',
    description: 'Rules of use, acceptable behavior, disclaimers, and service terms.',
  },
  cookies: {
    label: 'Cookie Policy',
    path: '/cookie-policy',
    description: 'Browser storage, essential preferences, and third-party ad cookies.',
  },
};

export const CONTENT_PAGE_KEYS: ContentPageKey[] = ['about', 'privacy', 'terms', 'cookies'];

export const DEFAULT_CONTENT_PAGES: ContentPagesMap = {
  about: {
    title: 'About iLoveTools',
    subtitle: 'A fast, privacy-first collection of free online PDF, image, QR, URL, text, and developer utilities built by Thard Studio.',
    lastUpdated: 'December 2026',
    html: `<section class="page-callout">
  <p><strong>Our Promise:</strong> Every enabled utility on iLoveTools is completely free to use with no account walls, no subscriptions, no trial timers, and no hidden watermarks added to your files.</p>
</section>

<h2>Who We Are</h2>
<p><strong>iLoveTools</strong> is an open-access web utility platform created and maintained by <a href="https://thardstudio.com" target="_blank" rel="noopener noreferrer">Thard Studio</a>. We built it out of frustration with everyday online tools that lock simple features behind monthly paywalls, clutter screens with misleading download buttons, or force you to upload private documents just to merge two PDFs.</p>
<p>Whether you are a student combining lecture notes, a designer optimizing images for the web, a developer inspecting JSON or JWT tokens, or someone scanning a QR code on mobile, our goal is to give you reliable, straightforward tools that work in seconds.</p>

<h2>What Makes iLoveTools Different</h2>
<div class="page-grid">
  <div class="page-card">
    <h3>100% Free &amp; Open Access</h3>
    <p>All tools are supported by clearly labeled, non-intrusive advertisements instead of paid tiers, locked exports, or daily task limits.</p>
  </div>
  <div class="page-card">
    <h3>Local-First Privacy</h3>
    <p>Core PDF, image, QR, text, developer, and calculator tools run directly inside your browser using modern Web APIs, so your files never leave your device.</p>
  </div>
  <div class="page-card">
    <h3>Zero Signup Required</h3>
    <p>Open any tool and start working immediately. You never have to create an account, verify an email address, or install desktop software.</p>
  </div>
  <div class="page-card">
    <h3>Honest Engineering</h3>
    <p>Every live tool produces real, verifiable output. Features requiring specialized server workers are clearly marked instead of showing fake progress bars.</p>
  </div>
</div>

<h2>Our Tool Categories</h2>
<ul>
  <li><strong>PDF Tools:</strong> Merge, split, compress, rotate, reorder, crop, add page numbers, watermark, convert between PDF and images, and more — directly on your device.</li>
  <li><strong>Image Tools:</strong> Compress, resize, crop, convert formats (JPG, PNG, WebP), rotate/flip, remove metadata, apply filters, add watermarks, and pick colors.</li>
  <li><strong>QR Code Tools:</strong> Generate crisp PNG and SVG QR codes for URLs, Wi-Fi networks, plain text, email, and phone numbers, or scan QR codes right from your camera or uploaded images.</li>
  <li><strong>URL &amp; Link Tools:</strong> Shorten long URLs using verified third-party providers, encode/decode query strings, build UTM campaign tags, validate URLs, and inspect redirects.</li>
  <li><strong>Text &amp; Writing Tools:</strong> Count words and characters, convert text casing, compare differences, sort lines, convert Markdown to HTML, remove duplicates, and generate clean URL slugs.</li>
  <li><strong>Developer &amp; Utility Tools:</strong> Format and validate JSON, convert CSV ↔ JSON, test regular expressions, decode JWT tokens, generate secure passwords and UUIDs, calculate loans, BMI, tips, and more.</li>
</ul>

<h2>How We Keep It Free</h2>
<p>Running and continuously improving a fast, ad-honest utility platform costs time and infrastructure. Rather than charging subscriptions or placing annoying paywalls in front of your files, iLoveTools uses clearly marked advertising units placed thoughtfully around content—never obstructing tool buttons, drop zones, or downloads.</p>

<h2>Security &amp; Architecture</h2>
<p>Modern browsers are remarkably capable. By leveraging client-side technologies such as HTML5 Canvas, <code>pdf-lib</code>, <code>pdfjs-dist</code>, and Web Crypto APIs, your sensitive documents, receipts, resumes, and photos stay inside your browser memory while processing. Only network-inherent tools (such as the URL Shortener and Redirect Checker) send submitted URLs to our server to complete the request safely.</p>

<h2>Get in Touch</h2>
<p>Have a feature request, spotted a bug, or want to suggest a new free utility? We love hearing from our users. Visit our <a href="/contact">Contact page</a> or email us directly at <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Clear, transparent details about how iLoveTools handles your files, browser data, analytics, and third-party services.',
    lastUpdated: 'December 2026',
    html: `<section class="page-callout">
  <p><strong>Privacy Summary:</strong> Most tools on iLoveTools process your files entirely inside your web browser. We do not sell personal data, we do not require accounts, and we do not store copies of your PDFs, images, or text documents.</p>
</section>

<h2>1. Overview &amp; Scope</h2>
<p>This Privacy Policy explains how <strong>iLoveTools</strong> (a product of <a href="https://thardstudio.com" target="_blank" rel="noopener noreferrer">Thard Studio</a>, accessible at <code>https://ilovetools.thardstudio.com</code>) collects, uses, and protects information when you visit or use our website and online utilities.</p>
<p>By accessing or using iLoveTools, you agree to the practices described in this policy. If you do not agree, please discontinue use of the site.</p>

<h2>2. Local Browser Processing (Files &amp; Text)</h2>
<p>Our core PDF, Image, QR Code, Text, Developer, and Calculator tools operate <strong>client-side inside your web browser</strong>. When you select, drag, or paste files or content into these tools:</p>
<ul>
  <li>Files are read into your browser's temporary local memory (RAM) only.</li>
  <li>Processing takes place locally on your computer or mobile device.</li>
  <li>We do <strong>not</strong> upload, transmit, inspect, or store the contents or filenames of those files on our servers.</li>
  <li>When you close or refresh the browser tab, temporary in-memory blobs are automatically released by your browser.</li>
</ul>

<h2>3. Server-Assisted Tools (URL Utilities)</h2>
<p>A small subset of tools inherently require network requests to function:</p>
<ul>
  <li><strong>URL Shortener:</strong> The destination URL you submit is validated on our server and forwarded to a supported third-party shortening provider (such as <code>is.gd</code>, <code>TinyURL</code>, or <code>v.gd</code>) unless you select another option. Basic metadata (short code, destination URL, creation time, and aggregate click count) may be stored in our database to manage links.</li>
  <li><strong>Redirect Checker:</strong> Submitted URLs are inspected server-side solely to trace HTTP redirect hops and return status codes safely while blocking private/internal network addresses.</li>
</ul>
<p>Do not submit URLs containing private passwords, secret access tokens, or confidential personal information to online link tools.</p>

<h2>4. Aggregate Usage Analytics</h2>
<p>To understand which tools are most helpful and maintain platform reliability, we collect <strong>anonymous, aggregated usage metrics</strong>, including:</p>
<ul>
  <li>Total page visits and daily visit counts.</li>
  <li>Which tool ID/category was executed and whether the operation succeeded or returned an error.</li>
  <li>Numeric file counts and total byte sizes processed (for example, "1 file, 420 KB") — <strong>never</strong> filenames, file contents, or pasted text.</li>
</ul>
<p>These aggregate counters contain no account identifiers and cannot be used to reconstruct your documents.</p>

<h2>5. Browser Storage &amp; Cookies</h2>
<p>We use browser <code>localStorage</code> minimally to save interface preferences such as your selected Light or Dark color theme. We do not use authentication cookies for general site visitors because user accounts are not required. For more details on advertising and storage technologies, please read our <a href="/cookie-policy">Cookie Policy</a>.</p>

<h2>6. Advertising &amp; Third-Party Services</h2>
<p>To keep iLoveTools free for everyone, we may display advertisements provided by third-party advertising networks (such as Google AdSense or other vetted display ad partners). These third-party providers may use cookies, web beacons, or device identifiers in accordance with their own privacy policies and your regional consent preferences to deliver, cap, and measure advertisements.</p>
<p>We do not share your local browser-processed files or pasted text with advertisers.</p>

<h2>7. Data Retention &amp; Security</h2>
<p><strong>Automatic 24-Hour Deletion:</strong> Any temporary server-side user data—including uploaded files, converted or generated files, temporary records, recent tool activity logs, and runtime error logs—is automatically deleted <strong>24 hours after creation</strong> by an hourly cleanup job. When someone opens a deleted or expired item, we display &ldquo;This file has expired.&rdquo; Core browser-based tools process files locally in memory without uploading them to our servers, while short URLs, aggregate anonymized analytics, site settings, and content pages are kept so the site and shared links continue working.</p>
<p>We apply reasonable technical and organizational safeguards including HTTPS encryption in transit, strict server-side input validation, rate limiting against abuse, and SSRF protection on network utilities. Because no method of internet transmission or electronic storage is 100% infallible, we encourage users to avoid submitting highly sensitive credentials to any online URL utility.</p>

<h2>8. Children's Privacy</h2>
<p>iLoveTools is a general-audience productivity site and does not knowingly collect personal information from children under 13 (or the minimum applicable age in your jurisdiction). If you believe a child has submitted personal data to us directly, please contact us so we can remove it promptly.</p>

<h2>9. Your Privacy Rights</h2>
<p>Depending on your region (including the EEA, UK, California, and other jurisdictions), you may have rights to request access to, correction of, or deletion of any personal information you directly provided to us (for example, via email support). You can also clear local browser preferences anytime through your browser settings or manage personalized ad settings through your ad network preferences.</p>

<h2>10. Changes to This Policy</h2>
<p>We may update this Privacy Policy periodically as we add new tools or adjust platform services. Any revisions will be posted on this page with an updated "Last updated" date at the top.</p>

<h2>11. Contact Information</h2>
<p>If you have questions, feedback, or privacy requests regarding iLoveTools, please contact us via our <a href="/contact">Contact page</a> or email <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'Please read these terms carefully before using iLoveTools and any of our free online utilities.',
    lastUpdated: 'December 2026',
    html: `<section class="page-callout">
  <p><strong>Key Takeaway:</strong> You are free to use iLoveTools for both personal and commercial work at no cost. Please use the platform responsibly, keep backups of important files, and never use our tools for abusive, harmful, or illegal activity.</p>
</section>

<h2>1. Acceptance of Terms</h2>
<p>By accessing or using <strong>iLoveTools</strong> (operated by <a href="https://thardstudio.com" target="_blank" rel="noopener noreferrer">Thard Studio</a>), you agree to be bound by these Terms of Service and our <a href="/privacy-policy">Privacy Policy</a>. If you do not agree with any part of these terms, please do not use the website.</p>

<h2>2. Description of Service &amp; Free Access</h2>
<p>iLoveTools provides a suite of free online tools for working with PDF documents, images, QR codes, URLs, text, developer data formats, and everyday calculations. Access is provided without mandatory registration, subscriptions, or payment requirements. The platform may display clearly labeled advertisements to help cover development and hosting costs.</p>

<h2>3. Acceptable Use</h2>
<p>You agree to use iLoveTools only for lawful purposes and in compliance with all applicable regulations. You may <strong>not</strong> use the site to:</p>
<ul>
  <li>Shorten, redirect, or distribute links associated with phishing, malware, spam, fraud, illegal content, or deceptive practices.</li>
  <li>Attempt to bypass rate limits, probe private network infrastructure, exploit vulnerabilities, or launch automated denial-of-service traffic.</li>
  <li>Process or share content that infringes another party's copyright, trademark, privacy, or intellectual property rights.</li>
  <li>Interfere with, disrupt, or damage the normal operation of the website or advertising integrity.</li>
</ul>
<p>We reserve the right to disable abusive short links, restrict excessive automated requests, or block traffic that threatens platform stability or user safety.</p>

<h2>4. User Files &amp; Ownership</h2>
<p>You retain full ownership and responsibility for all files, text, images, URLs, and outputs you process with iLoveTools. We claim no rights or licenses over your documents. Because browser-based tools run locally, you are solely responsible for maintaining backups of your original files before compressing, cropping, editing, or converting them.</p>

<h2>5. Third-Party Links &amp; Services</h2>
<p>Certain tools (such as the URL Shortener) interact with independent third-party providers like <code>is.gd</code>, <code>TinyURL</code>, or <code>v.gd</code>. Advertisements and outbound links may also direct you to external websites. Thard Studio does not control and is not responsible for the availability, accuracy, content, or privacy practices of third-party websites or shortening services.</p>

<h2>6. Intellectual Property</h2>
<p>The iLoveTools brand name, logo, original UI design, custom code, and editorial content are owned by Thard Studio or its licensors and are protected by applicable intellectual property laws. You may not clone, resell, or redistribute the platform as your own product without written permission.</p>

<h2>7. Disclaimer of Warranties</h2>
<p>All tools and content on iLoveTools are provided on an <strong>"as is" and "as available"</strong> basis without warranties of any kind, whether express or implied, including but not limited to accuracy, fitness for a particular purpose, uninterrupted availability, or error-free conversion. Always verify converted documents, calculations, or formatted code before relying on them in critical legal, financial, medical, or production workflows.</p>

<h2>8. Limitation of Liability</h2>
<p>To the maximum extent permitted by applicable law, Thard Studio and its contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages—or any loss of data, revenue, profits, or documents—arising out of or related to your use of or inability to use iLoveTools.</p>

<h2>9. Availability &amp; Modifications</h2>
<p>We may add, modify, temporarily pause, or retire individual tools or features at any time without prior notice. We may also update these Terms of Service from time to time; continued use of the site after changes are posted constitutes acceptance of the revised terms.</p>

<h2>10. Contact</h2>
<p>Questions about these Terms of Service can be sent through our <a href="/contact">Contact page</a> or emailed to <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
  },
  cookies: {
    title: 'Cookie Policy',
    subtitle: 'How iLoveTools uses browser storage, essential preferences, and third-party advertising cookies.',
    lastUpdated: 'December 2026',
    html: `<section class="page-callout">
  <p><strong>Short Version:</strong> iLoveTools uses minimal browser storage solely to remember your theme preference. Third-party ad networks may set their own cookies when ads are enabled, and you can manage or block cookies anytime in your browser settings.</p>
</section>

<h2>1. What Are Cookies &amp; Local Storage?</h2>
<p>Cookies are small text files stored on your device by websites you visit. Modern web apps also use similar client-side storage technologies such as <code>localStorage</code> and <code>sessionStorage</code> to keep preferences directly in your browser without sending them back to a server on every request.</p>

<h2>2. How iLoveTools Uses Storage</h2>
<p>We aim to keep browser storage as lightweight and privacy-friendly as possible:</p>
<table>
  <thead>
    <tr>
      <th>Name / Key</th>
      <th>Type</th>
      <th>Purpose</th>
      <th>Duration</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>ilovetools_theme</code></td>
      <td>Local Storage (Essential)</td>
      <td>Remembers whether you chose Light Mode or Dark Mode so the interface stays consistent across visits.</td>
      <td>Persistent until cleared</td>
    </tr>
  </tbody>
</table>
<p>We do <strong>not</strong> store your uploaded PDFs, images, text snippets, or account tracking profiles in cookies.</p>

<h2>3. Advertising &amp; Third-Party Cookies</h2>
<p>Because iLoveTools is free to use with no subscriptions, the site may display clearly labeled advertisements served by third-party networks (such as Google AdSense or alternative ad partners). Depending on your browser settings and region, those partners may place or read cookies and similar identifiers to:</p>
<ul>
  <li>Deliver ads and prevent showing the same advertisement repetitively (frequency capping).</li>
  <li>Detect invalid clicks, fraud, and automated bot traffic.</li>
  <li>Measure aggregate ad performance and campaign reach.</li>
  <li>Personalize ads where permitted by law and your consent choices.</li>
</ul>
<p>Each third-party advertising partner operates under its own privacy and cookie policy. For Google advertising controls, you can review <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ad Settings</a> or learn more about how Google uses cookies in advertising.</p>

<h2>4. Analytics</h2>
<p>Our built-in tool analytics record anonymous, aggregate counts (such as total visits and how many times a tool was used) directly on our server without relying on cross-site advertising cookies or individual user profiles.</p>

<h2>5. How to Manage or Disable Cookies</h2>
<p>You have full control over cookies and browser storage at any time:</p>
<ul>
  <li><strong>Browser Settings:</strong> Use the Privacy or Site Data section of Chrome, Safari, Firefox, Edge, or Brave to view, block, or clear cookies and <code>localStorage</code>.</li>
  <li><strong>Private / Incognito Mode:</strong> Opening iLoveTools in a private window clears temporary storage automatically when you close the window.</li>
  <li><strong>Ad Personalization Controls:</strong> Visit industry opt-out portals such as <a href="https://optout.aboutads.info" target="_blank" rel="noopener noreferrer">aboutads.info</a> or <a href="https://youronlinechoices.eu" target="_blank" rel="noopener noreferrer">youronlinechoices.eu</a> to manage interest-based advertising preferences.</li>
</ul>
<p>Note that disabling <code>localStorage</code> or essential cookies will not break any PDF, image, QR, text, or developer tool—it simply means your Light/Dark mode preference may reset between visits.</p>

<h2>6. Updates to This Cookie Policy</h2>
<p>We may update this policy when adding new features, changing storage keys, or integrating advertising partners. Revisions take effect as soon as they are posted here with a refreshed "Last updated" date.</p>

<h2>7. Questions?</h2>
<p>If you have questions about cookies or data storage on iLoveTools, please reach out via our <a href="/contact">Contact page</a> or email <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
  },
};
