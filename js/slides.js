// ─────────────────────────────────────────────────────────────
//  Slide content. Each slide is the original 1280×800 artboard,
//  with data-s="n" marking the click (→) on which an element appears.
//  Elements without data-s are visible as soon as the slide arrives.
//  Links use data-open="<key>" and open beside the slide (see LINKS).
// ─────────────────────────────────────────────────────────────

const A = 'assets/';
const hdr = (section, n, pr = true) =>
  `<div class="hdr${pr ? ' pr' : ''}"><span>Ehikioya James Binitie</span><span>${section}</span><span>${n} / 15</span></div>`;
const z = (src, alt, style = '', extra = '') => {
  const tp = extra.includes('class="tp"');
  extra = extra.replace('class="tp"', '');
  return `<img class="z${tp ? ' tp' : ''}" src="${A}${src}" alt="${alt}" style="${style}" ${extra} draggable="false">`;
};
const seal = (src, cls, pos, rot) =>
  `<div class="seal ${cls}" style="${pos};--rot:${rot}deg" data-src="${A}${src}"></div>`;
const sealsA = (r1, r2) =>
  seal('p06_beyond_repair_dragon_wax_seal.png', 'round', 'top:-26px;right:-16px', r1) +
  seal('p06_beyond_repair_twin_dragon_wax_seal.png', 'oval', 'bottom:-46px;left:-20px', r2);
const sealsB = (r1, r2) =>
  seal('p07_beyond_repair_shield_wax_seal.png', 'round', 'top:-26px;right:-16px', r1) +
  seal('p07_beyond_repair_twin_dragon_wax_seal.png', 'oval', 'bottom:-46px;left:-20px', r2);
const cap = (b, t) => `<p class="cap"><b>${b}</b> ${t}</p>`;

// ── Links that open as a spatial side window ──────────────────
export const LINKS = {
  'pop-site': {
    type: 'iframe', title: 'POP! — Spatial Studio',
    url: 'https://pop-spatial-studio.beyondedge.chatgpt.site/',
  },
  'gh-pop1': { type: 'github', key: 'FNLFLSH/POP-', title: 'POP! · Version 1' },
  'gh-pop2': { type: 'github', key: 'FNLFLSH/POP_v2', title: 'POP! · Version 2' },
  'gh-pop3': { type: 'github', key: 'FNLFLSH/POP_V3', title: 'POP! · Version 3' },
  'gh-yahoo': { type: 'github', key: 'DSoyomokun/yahooRobot', title: 'Yahoo Robot' },
  'gh-impl': {
    type: 'github', key: 'DSoyomokun/yahooRobot/docs/IMPLEMENTATION_DETAILS.md',
    title: 'Yahoo Robot · Implementation details',
  },
  'br-archive': {
    type: 'site', path: '/collections', phone: true, title: 'Beyond Repair · Archive', url: 'https://beyondrepair.us/collections',
  },
  'robot-videos': {
    type: 'video', title: 'Yahoo Robot running',
    items: [
      { src: 'media/robot_run_1.mp4', caption: 'Yahoo Robot running' },
    ],
  },
  'beyondrepair': {
    type: 'site', path: '/collections/goliath', phone: true, title: 'Beyond Repair', url: 'https://beyondrepair.us/collections/goliath',
  },
};

// ── Stations in the room and the order of the guided tour ─────
export const STATIONS = {
  vault:   { name: 'Vault',   sub: 'Process, unlocked', slides: ['02'] },
  lab:     { name: 'Lab',     sub: 'Hardware · Software', slides: ['03', '04', '05'] },
  atelier: { name: 'Atelier', sub: 'Tech packs · Beyond Repair', slides: ['06', '07', '08', '09', '10', '11', '12', '13'] },
  next:    { name: 'What comes next', sub: 'The drone, the glasses, the bracelets', slides: ['14'] },
  contact: { name: 'About · Contact', sub: 'Say hello', slides: ['15'] },
};
export const TOUR = ['vault', 'lab', 'atelier', 'next', 'contact'];

// ── The slides ────────────────────────────────────────────────
export const SLIDES = {
'02': { section: 'Vault', html: `
<div class="slide vault-bg">
  <div class="hdr" style="border-color:#7A7D80"><span>Ehikioya James Binitie</span><span>Vault</span><span>02 / 15</span></div>
  <div style="flex:1;display:flex;gap:56px;align-items:center;min-height:0">
    <div style="flex:1;display:flex;flex-direction:column;gap:24px">
      <h1 class="vault-title">VAULT</h1>
      <p data-s="1" class="quote" style="font-size:28px;line-height:1.3;max-width:440px">Process, unlocked. Sketches, specs, samples and failures from every project inside.</p>
      <p data-s="2" class="eyebrow">Hardware · Footwear · Apparel · Interactive</p>
    </div>
    <div class="vault-grid flurry">
      ${z('p02_shoe_spec_sheet.jpg', 'Shoe spec sheet')}
      ${z('p02_shoe_pattern_pieces.jpg', 'Shoe pattern pieces')}
      ${z('p02_shoe_material_samples.jpg', 'Shoe material samples')}
      ${z('p02_tank_wax_spec.jpg', 'Tank wax spec')}
      ${z('p02_long_sleeve_sleeve_spec.jpg', 'Long sleeve sleeve spec')}
      ${z('p02_jorts_zip_detail.jpg', 'Jorts zip detail')}
      ${z('p02_robot_wiring.jpg', 'Robot wiring')}
      ${z('p02_early_robot_shell.jpg', 'Early robot shell')}
      ${z('p02_website_3d_characters.jpg', 'Website 3D characters', 'object-fit:contain;background:#2A2C2E')}
    </div>
  </div>
</div>` },

'03': { section: 'Hardware', html: `
<div class="slide helv-body">
  ${hdr('Hardware', '03', false)}
  <div style="flex:1;display:flex;gap:56px;min-height:0">
    <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:16px;min-width:0">
      <p class="eyebrow">Senior year · CSC 4120 Robotics · Team of 3</p>
      <h2 class="helv" style="font-size:54px">My step into hardware</h2>
      <p data-s="1" class="helv" style="font-weight:500;font-size:19px;line-height:1.35">The Yahoo Robot: a classroom robot built to deliver and collect papers so teachers could get back to teaching.</p>
      <p data-s="2" class="b14" style="max-width:640px">The vision was a fully autonomous classroom assistant that mapped the room, skipped empty desks, found raised hands and scanned finished work. With 26 days, we cut it to a working core: a GoPiGo3 and Raspberry Pi 4 that drives a row of desks, avoids obstacles and checks its own turns with an IMU.</p>
      <p data-s="2" class="b14" style="max-width:640px">We designed it around our own classroom: we mapped the desk layout, saw how much time went to handing out and collecting papers, and had the robot skip empty seats.</p>
      <p data-s="3" class="b14" style="max-width:640px">I led hardware integration: assembly, the Pi, sensors, camera, battery and power.</p>
      <div data-s="4" style="display:flex;flex-direction:column;gap:8px;max-width:660px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <p class="eyebrow" style="font-weight:700">How it works</p>
          <a class="bold-link" data-open="gh-impl">Implementation details ↗</a>
        </div>
        <div class="how">
          <div data-s="4"><p class="k">Platform</p><p>GoPiGo3 on a Raspberry Pi, pure Python with no ROS. Every script has a --simulate flag so it runs off the robot.</p></div>
          <div data-s="4"><p class="k">Sensing</p><p>Ultrasonic sensor checks for obstacles every 100 ms. BNO055 IMU reads heading. Webcam with OpenCV and MediaPipe Pose finds people and raised hands.</p></div>
          <div data-s="4"><p class="k">Driving</p><p>Encoder-based drives and turns with a timed fallback (about 1.5 s per 90°). The IMU checks every turn and logs the error.</p></div>
          <div data-s="4"><p class="k">Avoidance</p><p>An 8-step box maneuver steers around anything within 15 cm and puts the robot back on its original line.</p></div>
          <div data-s="4"><p class="k">Missions</p><p>Delivery and collection scripts read desk positions from a JSON config and stop 3 s at each occupied desk.</p></div>
          <div data-s="4"><p class="k">Workaround</p><p>Right turns were unreliable on our hardware, so every right turn became its left-turn equivalent.</p></div>
        </div>
      </div>
    </div>
    <div style="width:400px;display:flex;flex-direction:column;justify-content:center;gap:10px">
      <div class="glow-frame" style="--glow:#3aa0ff">${z('p03_concept_render_of_the_original_classroom_robot.jpg', 'Concept render of the original classroom robot', 'width:400px;height:300px;object-fit:cover;object-position:50% 45%;filter:grayscale(1) contrast(1.05)')}</div>
      <p class="cap" style="font-weight:500">The original vision: six-plus sensors, a paper tray and an overhead camera.</p>
      <div data-s="2" style="display:flex;flex-direction:column;gap:8px;margin-top:6px">${z('p03_blender_classroom_simulation_with_robot.jpg', 'Blender model of the classroom with the robot among the desks', 'width:400px;height:208px;object-fit:cover')}<p class="cap" style="font-weight:500">Modeled in Blender: the robot in a simulation of our classroom.</p></div>
      <a data-s="4" class="ghost-link" data-open="gh-yahoo">Team repo · DSoyomokun/yahooRobot ↗</a>
    </div>
  </div>
</div>` },

'04': { section: 'Hardware', html: `
<div class="slide helv-body">
  ${hdr('Hardware', '04', false)}
  <div style="flex:1;display:flex;gap:56px;min-height:0">
    <div style="display:flex;gap:10px;align-items:center">
      <div style="display:flex;flex-direction:column;gap:8px">${z('p02_early_robot_shell.jpg', 'Early robot in a white shell', 'width:190px;height:338px;object-fit:cover;filter:grayscale(1)')}<p class="cap">Early shell</p></div>
      <div class="glow-frame" style="--glow:#3aa0ff;display:flex;flex-direction:column;gap:8px">${z('p04_finished_robot_driving_with_blue_lights.jpg', 'Finished robot driving with blue lights', 'width:190px;height:338px;object-fit:cover')}<p class="cap">Finished, driving</p></div>
      <div style="display:flex;flex-direction:column;gap:8px">${z('p02_robot_wiring.jpg', 'Robot on the demo table with wiring exposed', 'width:254px;height:338px;object-fit:cover;filter:grayscale(1)')}<p class="cap">Demo day</p></div>
    </div>
    <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:20px;min-width:0">
      <h2 class="helv" style="font-size:52px">The one that got away</h2>
      <p data-s="1" class="b15">Days before demo day, our battery blew and took the Raspberry Pi with it. We never got to present the robot running. It still haunts me as the project I never got to finish.</p>
      <p data-s="2" class="b15">But I see it as the start of a brighter path. It was my jump into the deep end of hardware, where code only matters if the physical system holds up, and it shaped how I think about everything I build now.</p>
      <p data-s="3" class="helv" style="font-weight:500;font-size:21px;line-height:1.35">And who knows. I can always come back to it.</p>
      <a data-s="3" class="btn-outline" data-open="robot-videos">▶&nbsp; Watch the robot run</a>
    </div>
  </div>
</div>` },

'05': { section: 'Software', html: `
<div class="slide">
  ${hdr('Software', '05', false)}
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
    <div style="display:flex;flex-direction:column;gap:10px"><p class="eyebrow">Software · Live events</p>
      <h2 class="helv" style="font-weight:800;font-size:96px;line-height:.9;letter-spacing:-.03em">POP!</h2>
      <p class="quote" style="font-weight:700;font-size:26px;line-height:1.1">A spatial platform for live events</p></div>
    <div data-s="1" style="display:flex;flex-direction:column;gap:10px;max-width:560px">
      <p class="b13">One of my Beyond Repair pop-ups drew 130 guests, and every question landed on me, from who was running the door to when to restock the alcohol. POP! gives each role its own view, so the host isn’t the bottleneck. It’s a platform I’m currently building to plan, run and discover live events, and I’ve started building it as a native iOS app.</p>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:40px;align-items:stretch">
    <a data-s="2" class="pop-card" data-open="pop-site" aria-label="Open POP Spatial Studio">
      <p class="eyebrow"><span class="live-dot"></span>Live build</p>
      <div style="display:flex;flex-direction:column;gap:10px"><span class="helv" style="font-size:40px;font-weight:800;letter-spacing:-.02em;line-height:1">POP! Spatial Studio ↗</span>
      <span style="font-size:13px;font-weight:500;line-height:1.5">POP! connects event planning, staffing, vendors and ticketing around an interactive 3D venue model, helping organizers design the space, coordinate everyone involved and guide attendees from discovery to the door.</span></div>
      <span class="pop-cta"><span class="live-dot"></span>Open the live studio <b>▸</b></span>
    </a>
    <div data-s="2" style="display:flex;flex-direction:column;gap:4px"><p class="eyebrow" style="margin-bottom:8px">Earlier versions</p>
      <a class="repo-row" data-open="gh-pop1"><span class="helv" style="font-size:17px;font-weight:700">Version 1</span><span>FNLFLSH/POP- ↗</span></a>
      <a class="repo-row" data-open="gh-pop2"><span class="helv" style="font-size:17px;font-weight:700">Version 2</span><span>FNLFLSH/POP_v2 ↗</span></a>
      <a class="repo-row" data-open="gh-pop3"><span class="helv" style="font-size:17px;font-weight:700">Version 3</span><span>FNLFLSH/POP_V3 ↗</span></a>
      <p class="b13" style="margin-top:8px">Each repo tried a different take on the same problem before it became Spatial Studio. The native iOS version is in progress and not public yet.</p>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;align-items:start">
    <div data-s="3" class="step-col"><p class="eyebrow">01 · Plan</p><p class="helv" style="font-size:19px;font-weight:700">Arrange the venue in 3D</p><p class="b13">At the center of POP! is an iPad planning tool that lets organizers arrange a 3D model of a venue and assign people to the spaces they’ll manage.</p></div>
    <div data-s="3" class="step-col"><p class="eyebrow">02 · Staff &amp; vendors</p><p class="helv" style="font-size:19px;font-weight:700">Everyone gets their own view</p><p class="b13">A host can place a check-in station by the entrance, assign a teammate and hand them a ticket scanner. Vendors get access too, with their own insights and the tools they need to have a successful night.</p></div>
    <div data-s="3" class="step-col"><p class="eyebrow">03 · Attend</p><p class="helv" style="font-size:19px;font-weight:700">Discovery to the door</p><p class="b13">For attendees, the vision is a single place to discover an event, buy a ticket, get directions, and preview the space before arriving.</p></div>
  </div>
</div>` },

'06': { section: 'Tech packs', html: `
<div class="slide">
  ${hdr('Tech packs', '06')}
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:28px">
    <h1 style="font-family:'Pirata One',serif;font-weight:400;font-size:132px;line-height:.95;letter-spacing:.01em;white-space:nowrap">Tech Pack Designs</h1>
    <p data-s="1" class="quote" style="font-size:28px;line-height:1.3;max-width:760px">A look at the designs and tech packs I created for factories: the documents that turn an idea into something a manufacturer can build.</p>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px">
      <div data-s="2" class="col8">${z('p02_shoe_spec_sheet.jpg', 'Footwear tech pack', 'height:250px', 'class="tp"')}<p class="eyebrow">Footwear</p></div>
      <div data-s="2" class="col8">${z('p06_tank_tech_pack.jpg', 'Tank tech pack', 'height:250px', 'class="tp"')}<p class="eyebrow">Tank</p></div>
      <div data-s="2" class="col8">${z('p06_long_sleeve_tech_pack.jpg', 'Long sleeve tech pack', 'height:250px', 'class="tp"')}<p class="eyebrow">Long sleeve</p></div>
      <div data-s="2" class="col8">${z('p06_jorts_tech_pack.jpg', 'Jorts tech pack', 'height:250px', 'class="tp"')}<p class="eyebrow">Jorts</p></div>
    </div>
  </div>
  ${sealsA(-8, -6)}
</div>` },

'07': { section: 'Tech packs', html: `
<div class="slide">
  ${hdr('Tech packs', '07')}
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
    <div style="display:flex;flex-direction:column;gap:10px"><p class="eyebrow">Footwear · BR Low</p><h2 class="gothic">Design to factory</h2></div>
    <p data-s="1" class="b14" style="max-width:470px">A low-top skate shoe with a leather wing overlay and raw, frayed canvas edges, carried from spec sheet to production patterns.</p>
  </div>
  <div style="flex:1;display:flex;gap:24px;min-height:0">
    <div data-s="2" style="flex:1;display:flex;flex-direction:column;gap:10px;min-width:0">${z('p02_shoe_spec_sheet.jpg', 'BR Low spec sheet', 'height:470px', 'class="tp"')}${cap('Spec sheet.', 'Both profiles, a colorway study, tongue tags, insole, outsole and the BR heel mark.')}</div>
    <div data-s="3" style="width:420px;display:flex;flex-direction:column;gap:10px">${z('p02_shoe_pattern_pieces.jpg', 'Factory pattern pieces', 'width:420px;height:470px', 'class="tp"')}${cap('Production patterns.', 'The wing, heel tab and tongue label, cut from the artwork.')}</div>
  </div>
  ${sealsB(7, 5)}
</div>` },

'08': { section: 'Tech packs', html: `
<div class="slide">
  ${hdr('Tech packs', '08')}
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
    <div style="display:flex;flex-direction:column;gap:10px"><p class="eyebrow">Footwear · BR Low</p><h2 class="gothic">Material to sample</h2></div>
    <p data-s="1" class="b14" style="max-width:470px">Testing how the moulded leather wing held its shape, how the raw canvas frayed, and whether the embossed logo read on suede.</p>
  </div>
  <div style="flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;min-height:0">
    <div data-s="2" style="display:flex;flex-direction:column;gap:10px">${z('p02_shoe_material_samples.jpg', 'Material samples', 'width:100%;height:270px;object-fit:cover')}${cap('Material samples.', 'Wing, embossed suede label and heel piece on the factory sheet.')}${z('p08_heel_close_up_of_the_finished_pair.jpg', 'Heel close-up of the finished pair', 'width:100%;height:180px;object-fit:cover')}</div>
    <div data-s="3" style="display:flex;flex-direction:column;gap:10px">${z('p08_finished_br_low_sample_side_profile.jpg', 'Finished BR Low sample, side profile', 'width:100%;height:470px;object-fit:cover')}${cap('Final sample.', 'Wing, raw edge, heel mark and contrast laces, as specified.')}</div>
  </div>
  ${sealsA(-5, -9)}
</div>` },

'09': { section: 'Tech packs', html: `
<div class="slide">
  ${hdr('Tech packs', '09')}
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
    <div style="display:flex;flex-direction:column;gap:10px"><p class="eyebrow">Apparel · Goliath</p><h2 class="gothic readable">The Goliath tank</h2></div>
    <p data-s="1" class="helv" style="max-width:470px;font-size:30px;font-weight:700;line-height:1.15">Waxed cotton in black and white.</p>
  </div>
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px">
    <div data-s="2" class="col10">${z('p06_tank_tech_pack.jpg', 'Tank tech pack v1', 'height:392px', 'class="tp"')}${cap('v1.', 'Chest mark, a script logo down the side seam and a large back graphic.')}</div>
    <div data-s="2" class="col10">${z('p09_tank_tech_pack_v2.jpg', 'Tank tech pack v2', 'height:392px', 'class="tp"')}${cap('v2.', 'The second design: a cleaner take that lets the chest mark and back graphic lead.')}</div>
    <div data-s="3" class="col10">${z('p02_tank_wax_spec.jpg', 'Wax finish specification', 'height:392px', 'class="tp"')}${cap('Finish.', 'The manufacturer spec for the waxing process, referenced to Dior’s luster jeans. The wax goes on unevenly on purpose, heavier in places, with splatter matched to the reference.')}</div>
    <div data-s="3" class="col10">${z('p09_tank_tech_pack_v2_white.jpg', 'Tank tech pack v2, white', 'height:392px', 'class="tp"')}${cap('White.', 'Black and white are both sold on the site for $50.')}</div>
  </div>
  ${sealsB(9, 4)}
</div>` },

'10': { section: 'Tech packs', html: `
<div class="slide">
  ${hdr('Tech packs', '10')}
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
    <div style="display:flex;flex-direction:column;gap:10px"><p class="eyebrow">Apparel · Long sleeve</p><h2 class="gothic readable">Spec <span style="font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:.8em;margin:0 .08em">vs.</span> sample</h2></div>
    <p data-s="1" class="b14" style="max-width:470px">A fitted long sleeve with a screen-printed cross and wings, a 3-button placket and a sleeve that widens at the cuff.</p>
  </div>
  <div style="flex:1;display:flex;gap:40px;min-height:0">
    <div data-s="2" style="width:420px;display:flex;flex-direction:column;gap:10px">
      <p class="eyebrow">The spec</p>
      <div style="display:flex;gap:16px">${z('p06_long_sleeve_tech_pack.jpg', 'Long sleeve tech pack overview', 'width:202px;height:286px', 'class="tp"')}${z('p02_long_sleeve_sleeve_spec.jpg', 'Sleeve spec page with five buttons and a gusset', 'width:202px;height:286px', 'class="tp"')}</div>
      ${cap('The tech pack', 'called for 5 working buttons per sleeve, opening onto a gusset that adds 2 inches at the cuff.')}
    </div>
    <div data-s="3" style="flex:1;display:flex;flex-direction:column;gap:10px;min-width:0">
      <p class="eyebrow">The sample</p>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px">
        ${z('p10_black_sample_front.jpg', 'Black sample, front', 'width:100%;height:220px;object-fit:cover')}
        ${z('p10_white_sample_back.jpg', 'White sample, back', 'width:100%;height:220px;object-fit:cover')}
        ${z('p10_black_sleeve_with_straight_zip.jpg', 'Black sample, sleeve zip', 'width:100%;height:200px;object-fit:cover')}
        ${z('p10_white_sleeve_with_diagonal_zip.jpg', 'White sample, sleeve zip', 'width:100%;height:200px;object-fit:cover')}
      </div>
      ${cap('What changed:', 'the buttons I wanted couldn’t be made without custom hardware, and the cost of producing it didn’t make sense. So I switched to a zip. It opens the sleeve the same way, and unzipped, it gives the cuff the flared look I was after.')}
    </div>
  </div>
  ${sealsA(-10, -4)}
</div>` },

'11': { section: 'Tech packs', html: `
<div class="slide">
  ${hdr('Tech packs', '11')}
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:40px">
    <div style="display:flex;flex-direction:column;gap:10px"><p class="eyebrow">Apparel · Jorts</p><h2 class="gothic">Hardware on a garment</h2></div>
    <p data-s="1" class="b14" style="max-width:470px">Eleven pages specifying leathers, a two-way zip that changes the silhouette, and custom metal hardware.</p>
  </div>
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px">
    <div data-s="2" class="col10">${z('p06_jorts_tech_pack.jpg', 'Jorts tech pack overview', 'height:392px', 'class="tp"')}${cap('Overview.', 'Croc-embossed and lambskin panels, a padded waistband and drawcord laces.')}</div>
    <div data-s="2" class="col10">${z('p02_jorts_zip_detail.jpg', 'Zip detail page', 'height:392px', 'class="tp"')}${cap('The zip.', 'One full-length side zip, two sliders: open the top for a hidden pocket, the bottom to flare the leg.')}</div>
    <div data-s="3" class="col10">${z('p11_lace_tip_specification.jpg', 'Lace tip specification', 'height:392px', 'class="tp"')}${cap('Lace tips.', 'A pointed shape cast in silver and engraved with original artwork.')}</div>
    <div data-s="3" class="col10">${z('p11_engraving_artwork.jpg', 'Engraving artwork', 'height:392px', 'class="tp"')}${cap('Engraving.', 'The gothic illustration that wraps the opened lace end.')}</div>
  </div>
  ${sealsB(6, 7)}
</div>` },

'12': { section: 'Interactive', html: `
<div class="slide">
  ${hdr('Interactive', '12')}
  <div style="display:flex;align-items:flex-end;gap:40px">
    <div style="display:flex;flex-direction:column;gap:10px;flex-shrink:0"><p class="eyebrow">Interactive · beyondrepair.us</p><h2 class="gothic">The Bridge</h2></div>
    <p data-s="1" class="b14" style="max-width:600px">My website is where HCI meets my own digital world. It’s the bridge into Beyond Repair: instead of just browsing a store, visitors step inside and enter my world, choosing a side, meeting the characters and walking through each collection. Shopify underneath, with my own code for the 3D, the animation, the checkout extras and the chatbot. Every page, in the order a visitor crosses it.</p>
  </div>
  <div style="display:flex;gap:10px">
    <div data-s="2" class="flow">${z('p12_enter_page_the_spinning_3d_br_crest_with_a_hand_dr.jpg', 'Enter page: the spinning 3D BR crest', 'object-position:50% 50%;background:#fff')}<p class="eyebrow">Enter</p></div><span data-s="2" class="arrow">→</span>
    <div data-s="2" class="flow">${z('p02_website_3d_characters.jpg', 'Archive with 3D characters', 'background:#fff')}<p class="eyebrow">Archive</p></div><span data-s="2" class="arrow">→</span>
    <div data-s="2" class="flow">${z('p12_goliath_collection_page_lookbook_video_in_an_ornat.jpg', 'Goliath collection page', 'object-position:50% 20%;background:#fff')}<p class="eyebrow">Collection</p></div><span data-s="2" class="arrow">→</span>
    <div data-s="2" class="flow">${z('p12_tank_product_page_with_colour_and_size_options_in_.jpg', 'Tank product page', 'object-position:50% 30%;background:#000')}<p class="eyebrow">Product</p></div>
  </div>
  <div style="display:grid;grid-template-columns:1.25fr 1.25fr 1fr;gap:28px;align-items:start">
    <div data-s="3" class="col8" style="min-width:0">${z('p12_beyondagent_chat_where_a_customer_asks_to_change_t.jpg', 'BeyondAgent chat and Telegram handoff', 'width:100%;height:170px;object-fit:cover;object-position:50% 20%;background:#0A0A0A')}<p style="font-family:'Cormorant Garamond',serif;font-size:22px;font-weight:700">The site answers for me</p><p class="b13">BeyondAgent handles orders, sizing and returns in chat. When it can't solve something, it pings me on Telegram with a summary and the full transcript.</p></div>
    <div data-s="3" class="col8" style="min-width:0">${z('p12_the_collection_page_in_dark_mode_with_silver_frame.jpg', 'Dark mode beside light mode', 'width:100%;height:170px;object-fit:cover;object-position:50% 62%;background:#3C3C3C')}<p style="font-family:'Cormorant Garamond',serif;font-size:22px;font-weight:700">Contrast as navigation</p><p class="b13">The enter page says "choose your side": dark or light, and the whole site follows, down to the frames turning from black to silver. Color shows up only where it matters, on the product.</p></div>
    <div data-s="4" style="display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:6px">
      <a data-open="beyondrepair" aria-label="Enter beyondrepair.us" style="display:block;width:96px;height:112px;perspective:600px;cursor:pointer"><img class="br-spin" src="${A}p12_beyond_repair_br_crest.png" alt="Beyond Repair BR crest" style="width:96px;height:112px;object-fit:contain"></a>
      <a class="bold-link big" data-open="beyondrepair">Enter the full site ↗</a>
      <p class="quote" style="font-weight:700;font-size:20px;line-height:1.2;text-align:center">↑ Click the crest to enter<br>and see for yourself</p>
    </div>
  </div>
  ${sealsA(-6, -7)}
</div>` },

'13': { section: 'Interactive', html: `
<div class="slide">
  ${hdr('Interactive', '13')}
  <div style="display:flex;flex-direction:column;gap:10px">
    <p class="eyebrow">Interactive · 3D + animation</p>
    <div style="display:flex;align-items:flex-end;gap:32px">
      <h2 class="gothic" style="font-size:52px;white-space:nowrap">Archive of Old Content</h2>
      <div data-s="1" style="display:flex;flex-direction:column;align-items:flex-start;gap:12px;max-width:430px">
        <p class="b14" style="line-height:1.5">Years of photos and video lived only on Instagram. I pulled that old content and repurposed it into the site’s archive: each collection gets its own 3D character and a page of its films and photos, so the whole brand reads like a timeline.</p>
        <a class="bold-link" data-open="br-archive">Explore the archive ↗</a>
      </div>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px">
    ${[
      ['2', 'Goliath', '', 'p13_goliath_character_in_a_white_tank_and_wrapped_hand.png', 'Goliath character', 150, 'p13_goliath_collection_page_framed_film_and_a_grid_of_.jpg', 'Goliath collection page'],
      ['3', 'Chaos', '', 'p13_chaos_character_crouching_in_a_knit_mask.png', 'Chaos character', 96, 'p13_chaos_collection_page_framed_film_and_a_grid_of_ch.jpg', 'Chaos collection page'],
      ['4', 'Heist', '', 'p13_heist_character_in_a_white_ski_mask_and_br_tee.png', 'Heist character', 150, 'p13_heist_collection_page_framed_film_and_night_photos.jpg', 'Heist collection page'],
    ].map(([s, n, t, ch, cha, h, pg, pga]) => `
    <div data-s="${s}" style="display:flex;flex-direction:column;gap:10px;min-width:0">
      <p class="gothic" style="font-size:34px;line-height:1">${n}</p>
      <div style="height:160px;background:#fff;display:flex;align-items:flex-end;justify-content:center;padding-top:8px;box-sizing:border-box">${z(ch, cha, `height:${h}px;max-width:100%;object-fit:contain`)}</div>
      ${z(pg, pga, 'width:100%;height:262px;object-fit:cover;object-position:50% 0;border:1px solid #2B2926')}
    </div>`).join('')}
  </div>
  ${sealsB(8, 3)}
</div>` },

'14': { section: 'Next', html: `
<div class="slide">
  ${hdr('Next', '14', false)}
  <div style="display:flex;flex-direction:column;gap:10px"><p class="eyebrow">What I'd pursue at Georgia Tech</p>
    <h2 class="helv" style="font-size:56px">What comes next</h2></div>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px">
    <div data-s="1" class="col12">${z('p14_spherical_tracking_drone_renders_clear_and_smoke_s.jpg', 'Spherical tracking drone renders', 'width:100%;height:220px;object-fit:cover', 'data-full="assets/p14_drone_renders_full_comparison.jpg"')}
      <div style="display:flex;flex-direction:column;gap:4px"><p class="helv" style="font-size:22px">Spherical tracking drone</p><p class="quote" style="font-weight:700;font-size:20px">Your own personal videographer.</p></div>
      <p class="b13">A sphere you throw into the air. It hovers, tracks you with AI, records, and cuts the clips. Not every creator or streamer can have a videographer on call. I've shot music videos and document my own work, so I know the job it would take over. The tracking technology already exists; my concept is the form.</p></div>
    <div data-s="2" class="col12">${z('p14_ar_glasses_frame_sliced_in_cura_ready_to_3d_print.jpg', 'AR glasses frame sliced in Cura', 'width:100%;height:220px;object-fit:cover')}
      <div style="display:flex;flex-direction:column;gap:4px"><p class="helv" style="font-size:22px">AR glasses</p><p class="quote" style="font-weight:700;font-size:20px">Draw it in the air.</p></div>
      <p class="b13">A project I started and set down. I printed the frames and wrote computer-vision software with my webcam: draw a box in the air with your finger and it creates a page. That's as far as it went. Taking it further is exactly the kind of work I want to do here.</p></div>
    <div data-s="3" class="col12">${z('p14_bracelet_development_blender_model_with_the_beyond.jpg', 'Bracelet development', 'width:100%;height:220px;object-fit:cover')}
      <div style="display:flex;flex-direction:column;gap:4px"><p class="helv" style="font-size:22px">Bracelets</p><p class="quote" style="font-weight:700;font-size:20px">One fit for every wrist.</p></div>
      <p class="b13"><b>A project I’m working on right now.</b> Modeled in Blender, then round after round of test prints in white and black PLA and fit trials on my own wrist. Next is testing the fit on a range of wrists, not just my own, and moving past PLA to materials better suited to something worn every day, working toward a universal fit that can be produced at scale.</p></div>
  </div>
</div>` },

'15': { section: 'About', html: `
<div class="slide">
  ${hdr('About · Contact', '15', false)}
  <div style="flex:1;display:flex;gap:72px;align-items:center;min-height:0">
    <div style="flex:1.3;display:flex;flex-direction:column;gap:20px;min-width:0">
      <p class="eyebrow">About</p>
      <h2 class="helv" style="font-size:64px;line-height:1">Ehikioya James Binitie</h2>
      <p data-s="1" class="helv" style="font-weight:500;font-size:22px;line-height:1.4;max-width:640px">Creative technologist. I work between code, cloth and circuitry, with a design interest in wearables.</p>
      <p data-s="2" class="b14" style="max-width:640px">I founded the streetwear brand Beyond Repair and built its site, from the 3D archive to the chatbot that answers customers for me. I led hardware integration on the Yahoo classroom robot, and I’m building POP!, a platform for planning and running live events. Every project here started with a problem I ran into myself, and I want to keep building at the place where people, software and physical things meet.</p>
      <p data-s="2" class="quote" style="font-weight:700;font-size:24px">Every day, a new evolution.</p>
    </div>
    <div data-s="3" style="flex:1;display:flex;flex-direction:column;gap:14px;min-width:0">
      <p class="eyebrow">Contact</p>
      <a class="contact-row" href="mailto:ejbinitie@gmail.com"><span>Email</span><b>ejbinitie@gmail.com ↗</b></a>
      <a class="contact-row" href="https://www.linkedin.com/in/ehikioya-binitie/" target="_blank" rel="noopener"><span>LinkedIn</span><b>in/ehikioya-binitie ↗</b></a>
      <a class="contact-row" href="https://github.com/FNLFLSH" target="_blank" rel="noopener"><span>GitHub</span><b>FNLFLSH ↗</b></a>
      <a class="contact-row" href="https://beyondrepair.us" target="_blank" rel="noopener"><span>Beyond Repair</span><b>beyondrepair.us ↗</b></a>
    </div>
  </div>
</div>` },
};
