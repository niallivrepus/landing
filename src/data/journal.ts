// Static, reviewed HTML shared by the server and browser. Never interpolate request data.
export const newsHtml = `<section id="news" aria-label="News and insights">
<nav class="journal-nav">
<a href="/">← Home</a>
<a href="/" aria-label="Jokuh home"><img width="48" src="/insight-media/chrome.webp" alt=""></a>
<a href="/?get=1">Get Jokuh ↓</a>
</nav>
<div class="nc">
<picture>
<source media="(max-aspect-ratio:4/5)" srcset="/insight-media/e3-m.jpg">
<img loading="lazy" src="/insight-media/e3-d.jpg" alt="OO’s glowing green lenses">
</picture>
<div>
<span>Jokuh &nbsp; / &nbsp; News &amp; Insights</span>
<h1>The Offline OS</h1>
<p>No signal. Wide awake.</p>
</div>
<a href="#stories" aria-label="Browse all articles">↓</a>
</div>
<div id="stories">
<h2>News &amp; Insights</h2>
<div class="tools">
<label>
<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
<circle cx="10" cy="10" r="7"/>
<path d="M15 15l7 7"/>
</svg>
<input type="search" placeholder="Search articles" aria-label="Search articles">
</label>
<div>
<button type="button" aria-pressed="true">All</button>
<button type="button" aria-pressed="false">Guides</button>
<button type="button" aria-pressed="false">Insights</button>
</div>
</div>
<p hidden role="status">No matching articles. Try another search or category.</p>
<details id="read-off-grid" data-kind="Guides">
<summary>
<div>
<span>Field guide &nbsp; / &nbsp; Messaging</span>
<h3>How to message without internet</h3>
<u>
</u>
</div>
<img loading="lazy" src="/insight-media/lit-d.jpg" alt="">
</summary>
<div class="copy">
<p>Nearby phones can communicate without a working internet connection when they have a compatible app, the right permissions and a local radio such as Bluetooth enabled. Jokuh uses nearby connections for some messaging features. Availability depends on your device, who is close and how both phones are set up.</p>

<h2>Set up before you go</h2>
<p>Install Jokuh and finish account setup while online. Connect with the person you plan to reach. Check nearby permissions on both phones and try a short message while you’re still together. Confirm receipt on the other screen.</p>
<h2>Does airplane mode work?</h2>
<p>Check the radios themselves. If all radios are off, the phone can’t exchange a message with another device. A phone with Bluetooth enabled may still be able to reach a nearby peer without cellular data.</p>
<h2>How far can a message travel?</h2>
<p>There is no fixed distance we can promise. Walls, device settings, background activity and a break in the chain can all affect delivery. A queued message can still be waiting on your phone.</p>
<p>Our city simulation shows a possible route through four phones. It requests no nearby access and sends nothing to other people. It is an illustration, not a range test.</p>
<a href="/off-grid">Read the off-grid guide</a>
<button type="button">Close article ↑</button>
</div>
</details>
<details id="read-events" data-kind="Insights">
<summary>
<div>
<span>Insight &nbsp; / &nbsp; Events</span>
<h3>When the crowd overwhelms the network</h3>
<u>
</u>
</div>
<img loading="lazy" src="/insight-media/night.webp" alt="">
</summary>
<div class="copy">
<p>A festival can have excellent cellular coverage during setup and patchy service by the first headliner. For an organizer, a useful question is whether two crew members can still coordinate a routine handoff across a crowded venue.</p>
<h2>Start with a single route</h2>
<p>Choose two staffed locations, such as the artist entrance and a hospitality tent. Agree on a noncritical task and keep the usual radio channel available. Set up compatible phones before guests arrive.</p>
<h2>Check what arrives</h2>
<p>Repeat the same short exchange at soundcheck and during peak attendance. Record how many messages arrived, how long they took and which stayed queued. Check the receiving phone. A sender tapping Send is only the start.</p>
<h2>Decide what to test next</h2>
<p>Compare the results with the crew’s existing workflow. This is a proposed evaluation, with no promise of venue-wide coverage. Keep emergency and safety communications on established channels.</p>
<p>For a pilot discussion, tell us the type of event, the two locations and what your crew needs to coordinate.</p>
<a class="pill" href="mailto:sales@jokuh.com?subject=Event%20pilot%20inquiry">Discuss an event pilot <i>↗</i>
</a>
<p>
<a href="/events">Open event guide →</a>
</p>
<button type="button">Close article ↑</button>
</div>
</details>
<details id="read-offline-os" data-kind="Insights">
<summary>
<div>
<span>Insight &nbsp; / &nbsp; The Offline OS</span>
<h3>Where did we say we’d meet?</h3>
<u>
</u>
</div>
<img loading="lazy" src="/insight-media/e3-d.jpg" alt="">
</summary>
<div class="copy">
<p>The lights go out. Maya’s waiting. You remember the time, but was it the bridge or the steps?</p>
<p>In Jokuh’s opening story, OO finds the plan you saved in Spine at four. River steps at six. That’s the first idea behind the Offline OS. What you’ve saved on your device should still be useful when the network disappears.</p>
<p>The second is about reaching each other. In the demo, four nearby phones pass your reply along to Maya. Each phone only needs to reach the next one. A real delivery depends on participating devices being in range and a path being available.</p>

<button type="button">Close article ↑</button>
</div>
</details>
</div>
</section>`;
export const eventsHtml = `<section id="news">
<nav class="journal-nav">
<a href="/">← Home</a>
<a href="/" aria-label="Jokuh home"><img width="48" src="/insight-media/chrome.webp" alt=""></a>
<a href="/?get=1">Get Jokuh ↓</a>
</nav>
<img class="event-hero" src="/insight-media/night.webp" alt="Green lights over a festival crowd">
<div id="stories">
<a href="/news#stories">News &amp; Insights</a>
<h1 class="event-title">When the crowd overwhelms the network</h1>
<div class="copy">
<p>A festival can have excellent cellular coverage during setup and patchy service by the first headliner. For an organizer, a useful question is whether two crew members can still coordinate a routine handoff across a crowded venue.</p>
<h2>Start with a single route</h2>
<p>Choose two staffed locations, such as the artist entrance and a hospitality tent. Agree on a noncritical task and keep the usual radio channel available. Set up compatible phones before guests arrive.</p>
<h2>Check what arrives</h2>
<p>Repeat the same short exchange at soundcheck and during peak attendance. Record how many messages arrived, how long they took and which stayed queued. Check the receiving phone. A sender tapping Send is only the start.</p>
<h2>Decide what to test next</h2>
<p>Compare the results with the crew’s existing workflow. This is a proposed evaluation, with no promise of venue-wide coverage. Keep emergency and safety communications on established channels.</p>
<p>For a pilot discussion, tell us the type of event, the two locations and what your crew needs to coordinate.</p>
<a class="pill" href="mailto:sales@jokuh.com?subject=Event%20pilot%20inquiry">Discuss an event pilot <i>↗</i>
</a>
<p>
<a href="/off-grid">Explore nearby messaging →</a>
</p>
</div>
</div>
</section>`;
