/* Lake Country — scene art, first half (sky, lake, shore). */
window.LC_SCENE_A = `
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" class="st-sky-top"/>
              <stop offset=".55" class="st-sky-mid"/>
              <stop offset="1" class="st-sky-low"/>
            </linearGradient>
            <linearGradient id="lakeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" class="st-lake-top"/>
              <stop offset="1" class="st-lake-bottom"/>
            </linearGradient>
            <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" class="st-grass-top"/>
              <stop offset="1" class="st-grass-bottom"/>
            </linearGradient>
            <radialGradient id="sunGlow" cx=".5" cy=".5" r=".5">
              <stop offset="0" class="st-sun-glow" stop-opacity=".85"/>
              <stop offset="1" class="st-sun-glow" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="poolGrad" cx=".5" cy=".5" r=".5">
              <stop offset="0" stop-color="#ffe9a8" stop-opacity=".6"/>
              <stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="duskGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#26356b" stop-opacity=".5"/>
              <stop offset=".55" stop-color="#7a4a6a" stop-opacity=".22"/>
              <stop offset="1" stop-color="#f08a4b" stop-opacity=".16"/>
            </linearGradient>
            <g id="cloudShape">
              <circle cx="24" cy="18" r="16"/>
              <circle cx="48" cy="10" r="20"/>
              <circle cx="74" cy="18" r="14"/>
              <rect x="10" y="16" width="78" height="18" rx="9"/>
            </g>
            <g id="pine">
              <rect x="-5" y="58" width="10" height="24" rx="2" fill="#172b45"/>
              <path d="M0 -8 L24 34 H-24 Z" fill="#35655c" stroke="#172b45" stroke-width="4" stroke-linejoin="round"/>
              <path d="M0 18 L30 66 H-30 Z" fill="#35655c" stroke="#172b45" stroke-width="4" stroke-linejoin="round"/>
            </g>
            <g id="birdShape">
              <path d="M-9 0 q4.5 -6 9 0 q4.5 -6 9 0" fill="none" stroke="#172b45" stroke-width="2.6" stroke-linecap="round"/>
            </g>
            <g id="boatA">
              <ellipse cx="0" cy="14" rx="26" ry="4" fill="#172b45" opacity=".16"/>
              <path d="M-26 0 q26 14 52 0 l-6 10 q-20 7 -40 0 Z" fill="#c9562a" stroke="#172b45" stroke-width="3.5" stroke-linejoin="round"/>
              <path d="M0 -6 V-40" stroke="#172b45" stroke-width="3.5" stroke-linecap="round"/>
              <path d="M2 -38 L24 -8 H2 Z" fill="#fffaf0" stroke="#172b45" stroke-width="3.5" stroke-linejoin="round"/>
            </g>
            <g id="boatB">
              <ellipse cx="0" cy="12" rx="22" ry="3.5" fill="#172b45" opacity=".16"/>
              <path d="M-22 0 q22 12 44 0 l-5 9 q-17 6 -34 0 Z" fill="#2f6f7e" stroke="#172b45" stroke-width="3.5" stroke-linejoin="round"/>
              <rect x="-12" y="-14" width="24" height="14" rx="3" fill="#fff4de" stroke="#172b45" stroke-width="3"/>
              <path d="M-8 -14 V-24 M8 -14 V-24" stroke="#172b45" stroke-width="3" stroke-linecap="round"/>
              <path d="M-14 -24 H14" stroke="#c9562a" stroke-width="4" stroke-linecap="round"/>
            </g>
          </defs>

          <!-- Sky, sun, clouds, birds -->
          <rect width="1000" height="560" fill="url(#skyGrad)"/>
          <g class="stars" fill="#fff6d8">
            <circle cx="90" cy="42" r="2.2"/><circle cx="168" cy="86" r="1.7"/><circle cx="246" cy="34" r="2"/>
            <circle cx="330" cy="74" r="1.6"/><circle cx="418" cy="40" r="2.1"/><circle cx="512" cy="88" r="1.7"/>
            <circle cx="604" cy="36" r="2"/><circle cx="690" cy="70" r="1.6"/><circle cx="768" cy="30" r="1.9"/>
            <circle cx="944" cy="52" r="1.8"/>
          </g>
          <g class="sun-group">
            <circle cx="852" cy="84" r="118" fill="url(#sunGlow)"/>
            <g class="sun-rays" stroke="#f3c377" stroke-width="5" stroke-linecap="round" opacity=".55">
              <path d="M852 10 V-8"/><path d="M852 158 V176"/><path d="M778 84 H760"/><path d="M926 84 H944"/>
              <path d="M800 32 L787 19"/><path d="M904 136 L917 149"/><path d="M904 32 L917 19"/><path d="M800 136 L787 149"/>
            </g>
            <circle cx="852" cy="84" r="46" class="sun-core"/>
          </g>
          <g fill="#fffaf0" opacity=".92">
            <g class="cloud cloud--1"><use href="#cloudShape" transform="translate(84 62)"/></g>
            <g class="cloud cloud--2"><use href="#cloudShape" transform="translate(432 40) scale(.72)"/></g>
            <g class="cloud cloud--3"><use href="#cloudShape" transform="translate(628 100) scale(.55)"/></g>
            <g class="cloud cloud--4"><use href="#cloudShape" transform="translate(300 120) scale(.42)"/></g>
          </g>
          <g class="birds">
            <g class="bird bird--1"><use href="#birdShape" transform="translate(0 0)"/></g>
            <g class="bird bird--2"><use href="#birdShape" transform="translate(0 0) scale(.8)"/></g>
            <g class="bird bird--3"><use href="#birdShape" transform="translate(0 0) scale(.65)"/></g>
          </g>

          <!-- Far hills -->
          <path class="hill-far" d="M0 200 C 80 150 160 140 240 166 C 320 130 420 128 500 160 C 580 132 680 134 760 162 C 840 136 920 140 1000 164 L1000 230 L0 230 Z"/>
          <path class="hill-near" d="M0 214 C 70 186 150 180 230 196 C 320 176 410 178 500 198 C 600 178 700 180 790 198 C 870 182 940 184 1000 196 L1000 236 L0 236 Z"/>

          <!-- Lake -->
          <rect x="0" y="196" width="1000" height="214" fill="url(#lakeGrad)"/>
          <g class="sun-path" fill="#ffd98a">
            <rect x="826" y="212" width="52" height="7" rx="3.5"/>
            <rect x="836" y="230" width="32" height="6" rx="3"/>
            <rect x="844" y="246" width="16" height="5" rx="2.5"/>
            <rect x="848" y="262" width="8" height="4" rx="2"/>
          </g>
          <g class="shine" fill="#fffaf0">
            <ellipse class="shine__dot" cx="150" cy="250" rx="24" ry="3"/>
            <ellipse class="shine__dot" cx="420" cy="232" rx="18" ry="2.5"/>
            <ellipse class="shine__dot" cx="640" cy="270" rx="22" ry="3"/>
            <ellipse class="shine__dot" cx="270" cy="300" rx="16" ry="2.5"/>
            <ellipse class="shine__dot" cx="560" cy="216" rx="14" ry="2"/>
            <ellipse class="shine__dot" cx="760" cy="252" rx="18" ry="2.5"/>
          </g>
          <g class="waves" fill="none" stroke="#f6ecd8" stroke-opacity=".5" stroke-width="4" stroke-linecap="round">
            <path class="wave" d="M110 238 q12 -9 24 0 q12 9 24 0"/>
            <path class="wave" d="M196 268 q10 -8 20 0 q10 8 20 0"/>
            <path class="wave" d="M320 228 q11 -8 22 0 q11 8 22 0"/>
            <path class="wave" d="M430 292 q10 -8 20 0 q10 8 20 0"/>
            <path class="wave" d="M520 244 q12 -9 24 0 q12 9 24 0"/>
            <path class="wave" d="M720 232 q10 -8 20 0 q10 8 20 0"/>
            <path class="wave" d="M760 300 q12 -9 24 0 q12 9 24 0"/>
            <path class="wave" d="M60 286 q10 -8 20 0 q10 8 20 0"/>
            <path class="wave" d="M300 320 q10 -8 20 0 q10 8 20 0"/>
          </g>
          <!-- Little island on the lake -->
          <g>
            <path d="M212 352 C 232 326 330 324 356 350 Z" fill="#4d7a5f"/>
            <g class="pine-sway pine-sway--sm"><use href="#pine" transform="translate(264 286) scale(.44)"/></g>
            <g class="pine-sway pine-sway--sm"><use href="#pine" transform="translate(300 294) scale(.34)"/></g>
            <rect x="318" y="318" width="20" height="16" rx="2" fill="#fff4de" stroke="#172b45" stroke-width="3"/>
            <path d="M315 319 L328 308 L341 319 Z" fill="#c9562a" stroke="#172b45" stroke-width="3" stroke-linejoin="round"/>
          </g>
          <!-- Boats on the lake -->
          <g class="boat boat--a" transform="translate(70 346)"><g class="boat__move"><use href="#boatA"/></g></g>
          <g class="boat boat--b" transform="translate(900 366)"><g class="boat__move"><use href="#boatB"/></g></g>

          <!-- Shore and grass -->
          <path d="M0 398 C 120 382 240 404 380 396 C 520 388 640 376 760 390 C 860 400 940 392 1000 386 L1000 560 L0 560 Z" fill="#ecd9ae"/>
          <path d="M0 412 C 120 396 240 418 380 410 C 520 402 640 390 760 404 C 860 414 940 406 1000 400 L1000 560 L0 560 Z" fill="url(#grassGrad)"/>

          <!-- Pines behind the town -->
          <g class="pine-sway"><use href="#pine" transform="translate(166 416) scale(.84)"/></g>
          <g class="pine-sway"><use href="#pine" transform="translate(332 414) scale(.7)"/></g>
          <g class="pine-sway"><use href="#pine" transform="translate(510 412) scale(.62)"/></g>
          <g class="pine-sway"><use href="#pine" transform="translate(686 414) scale(.72)"/></g>
          <g class="pine-sway"><use href="#pine" transform="translate(912 416) scale(.9)"/></g>

          <!-- Road -->
          <path d="M0 528 H1000" stroke="#cbb387" stroke-width="3"/>
          <rect x="0" y="528" width="1000" height="32" fill="#f3e2c2"/>
          <path d="M0 546 H1000" stroke="#172b45" stroke-opacity=".18" stroke-width="3" stroke-dasharray="18 22"/>

          <!-- Street lamps with light pools -->
          <g class="lamps">
            <g transform="translate(126 500)"><ellipse class="pool" cx="0" cy="30" rx="48" ry="12" fill="url(#poolGrad)"/><rect x="-2.5" y="-62" width="5" height="62" rx="2" fill="#172b45"/><circle cx="0" cy="-68" r="9" fill="#ffe08a" stroke="#172b45" stroke-width="3.5"/></g>
            <g transform="translate(262 500)"><ellipse class="pool" cx="0" cy="30" rx="48" ry="12" fill="url(#poolGrad)"/><rect x="-2.5" y="-62" width="5" height="62" rx="2" fill="#172b45"/><circle cx="0" cy="-68" r="9" fill="#ffe08a" stroke="#172b45" stroke-width="3.5"/></g>
            <g transform="translate(428 500)"><ellipse class="pool" cx="0" cy="30" rx="48" ry="12" fill="url(#poolGrad)"/><rect x="-2.5" y="-62" width="5" height="62" rx="2" fill="#172b45"/><circle cx="0" cy="-68" r="9" fill="#ffe08a" stroke="#172b45" stroke-width="3.5"/></g>
            <g transform="translate(596 500)"><ellipse class="pool" cx="0" cy="30" rx="48" ry="12" fill="url(#poolGrad)"/><rect x="-2.5" y="-62" width="5" height="62" rx="2" fill="#172b45"/><circle cx="0" cy="-68" r="9" fill="#ffe08a" stroke="#172b45" stroke-width="3.5"/></g>
            <g transform="translate(764 500)"><ellipse class="pool" cx="0" cy="30" rx="48" ry="12" fill="url(#poolGrad)"/><rect x="-2.5" y="-62" width="5" height="62" rx="2" fill="#172b45"/><circle cx="0" cy="-68" r="9" fill="#ffe08a" stroke="#172b45" stroke-width="3.5"/></g>
            <g transform="translate(896 500)"><ellipse class="pool" cx="0" cy="30" rx="48" ry="12" fill="url(#poolGrad)"/><rect x="-2.5" y="-62" width="5" height="62" rx="2" fill="#172b45"/><circle cx="0" cy="-68" r="9" fill="#ffe08a" stroke="#172b45" stroke-width="3.5"/></g>
          </g>

          <!-- Wildflowers along the front -->
          <g>
            <circle cx="150" cy="514" r="4" fill="#f0b54a"/><circle cx="150" cy="514" r="1.6" fill="#fffaf0"/>
            <circle cx="330" cy="519" r="4" fill="#fffaf0"/><circle cx="330" cy="519" r="1.6" fill="#f0b54a"/>
            <circle cx="498" cy="512" r="4" fill="#f0b54a"/><circle cx="498" cy="512" r="1.6" fill="#fffaf0"/>
            <circle cx="672" cy="516" r="4" fill="#fffaf0"/><circle cx="672" cy="516" r="1.6" fill="#c9562a"/>
            <circle cx="884" cy="514" r="4" fill="#f0b54a"/><circle cx="884" cy="514" r="1.6" fill="#fffaf0"/>
          </g>

          <!-- 1. Farm Stand -->
          <g class="bldg" data-id="farm" data-tier="0" transform="translate(218 498)">
            <g class="bldg__inner">
              <ellipse cx="0" cy="3" rx="44" ry="7" fill="#172b45" opacity=".16"/>
              <rect x="-37" y="-64" width="5" height="64" rx="2" fill="#172b45"/>
              <rect x="32" y="-64" width="5" height="64" rx="2" fill="#172b45"/>
              <path d="M-42 -60 L-31 -94 L31 -94 L42 -60 Z" fill="#fff6e4"/>
              <path d="M-34 -60 L-25 -94 L-12 -94 L-18 -60 Z" fill="#c9562a"/>
              <path d="M-7 -60 L-3 -94 L3 -94 L7 -60 Z" fill="#c9562a"/>
              <path d="M18 -60 L12 -94 L25 -94 L34 -60 Z" fill="#c9562a"/>
              <path d="M-42 -60 L-31 -94 L31 -94 L42 -60 Z" fill="none" stroke="#172b45" stroke-width="4" stroke-linejoin="round"/>
              <rect x="-37" y="-36" width="74" height="36" rx="4" fill="#f6ecd8" stroke="#172b45" stroke-width="4"/>
              <path d="M-35 -25 H35" stroke="#c9562a" stroke-width="6"/>
              <g transform="rotate(-18 -23 -46)"><ellipse cx="-23" cy="-47" rx="6" ry="11" fill="#f2c14e" stroke="#172b45" stroke-width="3"/></g>
              <path d="M-31 -40 q6 4 10 0" stroke="#7fa45c" stroke-width="3" fill="none" stroke-linecap="round"/>
              <circle cx="-6" cy="-43" r="6" fill="#d54a2c" stroke="#172b45" stroke-width="3"/>
              <circle cx="7" cy="-44" r="6" fill="#8fb069" stroke="#172b45" stroke-width="3"/>
              <circle cx="22" cy="-45" r="8.5" fill="#e07a2f" stroke="#172b45" stroke-width="3"/>
              <path d="M22 -54 v-4" stroke="#172b45" stroke-width="3.5" stroke-linecap="round"/>
              <rect x="-14" y="-118" width="28" height="22" rx="5" fill="#fffaf0" stroke="#172b45" stroke-width="4"/>
              <path d="M0 -113 c4 3 5 9 0 13 c-5 -4 -4 -10 0 -13Z" fill="#f2c14e" stroke="#172b45" stroke-width="2.5"/>
              <g class="tier tier-2">
                <rect x="-44" y="-18" width="16" height="18" rx="3" fill="#e3c188" stroke="#172b45" stroke-width="3.5"/>
                <path d="M-44 -10 H-28" stroke="#172b45" stroke-width="3"/>
              </g>
              <g class="tier tier-3">
                <path d="M35 -92 V-128" stroke="#172b45" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M35 -128 L56 -120 L35 -112 Z" fill="#c9562a" stroke="#172b45" stroke-width="3" stroke-linejoin="round"/>
              </g>
              <g class="win-glow"><rect x="-32" y="-52" width="64" height="14" rx="4" fill="#ffe08a"/></g>
              <g class="tier tier-4">
                <rect x="-40" y="-22" width="76" height="7" rx="3.5" fill="#7fa45c" stroke="#172b45" stroke-width="3"/>
                <circle cx="-28" cy="-24" r="4" fill="#d54a2c" stroke="#172b45" stroke-width="2"/><circle cx="-8" cy="-24" r="4" fill="#f2c14e" stroke="#172b45" stroke-width="2"/><circle cx="14" cy="-24" r="4" fill="#fffaf0" stroke="#172b45" stroke-width="2"/><circle cx="32" cy="-24" r="4" fill="#d54a2c" stroke="#172b45" stroke-width="2"/>
              </g>
              <g class="tier tier-5">
                <path d="M0 -124 V-118" stroke="#172b45" stroke-width="3.5"/>
                <rect x="-17" y="-148" width="34" height="24" rx="6" fill="#c9562a" stroke="#172b45" stroke-width="4"/>
                <path d="M0 -142 l3 5 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1Z" fill="#f6c768" stroke="#172b45" stroke-width="2" stroke-linejoin="round"/>
              </g>
              <g class="tier tier-6">
                <path d="M-42 -60 L-31 -94 L31 -94 L42 -60" fill="none" stroke="#f2c14e" stroke-width="4" stroke-linejoin="round"/>
                <path d="M-31 -94 V-114" stroke="#172b45" stroke-width="3"/><path d="M-31 -114 L-15 -109 L-31 -104 Z" fill="#f2c14e" stroke="#172b45" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M31 -94 V-114" stroke="#172b45" stroke-width="3"/><path d="M31 -114 L47 -109 L31 -104 Z" fill="#f2c14e" stroke="#172b45" stroke-width="2.5" stroke-linejoin="round"/>
              </g>
            </g>
          </g>

          <!-- 2. Corn Crib Bakery -->
          <g class="bldg" data-id="bakery" data-tier="0" transform="translate(302 498)">
            <g class="bldg__inner">
              <ellipse cx="0" cy="3" rx="40" ry="6.5" fill="#172b45" opacity=".16"/>
              <rect x="14" y="-108" width="13" height="30" rx="2" fill="#c9562a" stroke="#172b45" stroke-width="3.5"/>
              <g fill="#fffaf0" opacity=".9">
                <circle cx="22" cy="-120" r="6"/><circle cx="30" cy="-134" r="8"/><circle cx="20" cy="-148" r="5"/>
              </g>
              <rect x="-34" y="-58" width="68" height="58" rx="5" fill="#fff4de" stroke="#172b45" stroke-width="4"/>
              <path d="M-43 -56 L0 -98 L43 -56 Z" fill="#172b45" stroke="#172b45" stroke-width="4" stroke-linejoin="round"/>
              <path d="M-25 -64 L0 -88 L25 -64" fill="none" stroke="#4d6a8a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
              <g transform="rotate(-28 -15 -74)">
                <ellipse cx="-15" cy="-74" rx="12" ry="7" fill="#e9a852" stroke="#172b45" stroke-width="3.5"/>
                <path d="M-21 -76 l3 -3 M-15 -78 l3 -3 M-9 -77 l3 -3" stroke="#fff4de" stroke-width="2.5" stroke-linecap="round"/>
              </g>
              <path d="M-9 0 V-18 a9 9 0 0 1 18 0 V0 Z" fill="#c9562a" stroke="#172b45" stroke-width="3.5" stroke-linejoin="round"/>
              <circle cx="5" cy="-9" r="2" fill="#fff4de"/>
              <circle cx="-22" cy="-34" r="7.5" fill="#f6c768" stroke="#172b45" stroke-width="3.5"/>
              <path d="M-22 -41.5 v15 M-29.5 -34 h15" stroke="#172b45" stroke-width="2.5"/>
              <g class="tier tier-2">
                <rect x="12" y="-42" width="17" height="19" rx="4" fill="#f6c768" stroke="#172b45" stroke-width="3.5"/>
                <path d="M12 -30 h17" stroke="#172b45" stroke-width="2.5"/>
                <rect x="10" y="-23" width="21" height="6" rx="3" fill="#c9562a" stroke="#172b45" stroke-width="3"/>
              </g>
              <g class="tier tier-3">
                <path d="M0 -100 V-128" stroke="#172b45" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M0 -128 L20 -120 L0 -112 Z" fill="#f2c14e" stroke="#172b45" stroke-width="3" stroke-linejoin="round"/>
              </g>
              <g class="win-glow"><circle cx="-22" cy="-34" r="8" fill="#ffe08a"/><rect x="-8" y="-16" width="16" height="14" rx="3" fill="#ffe08a"/></g>
              <g class="tier tier-4">
                <rect x="-42" y="-18" width="16" height="18" rx="3" fill="#e3c188" stroke="#172b45" stroke-width="3.5"/>
                <circle cx="-38" cy="-21" r="3.5" fill="#d54a2c" stroke="#172b45" stroke-width="2"/><circle cx="-30" cy="-21" r="3.5" fill="#f2c14e" stroke="#172b45" stroke-width="2"/>
              </g>
              <g class="tier tier-5">
                <rect x="-13" y="-140" width="26" height="42" rx="4" fill="#fff4de" stroke="#172b45" stroke-width="4"/>
                <path d="M-16 -140 L0 -156 L16 -140 Z" fill="#172b45" stroke="#172b45" stroke-width="3" stroke-linejoin="round"/>
                <circle cx="0" cy="-122" r="8" fill="#f6c768" stroke="#172b45" stroke-width="3"/>
                <path d="M0 -122 V-127 M0 -122 H4" stroke="#172b45" stroke-width="2.5" stroke-linecap="round"/>
              </g>
              <g class="tier tier-6">
                <path d="M-40 -62 L0 -98 L40 -62" fill="none" stroke="#f2c14e" stroke-width="4" stroke-linejoin="round"/>
                <path d="M0 -156 V-176" stroke="#172b45" stroke-width="3"/><path d="M0 -176 L16 -170 L0 -164 Z" fill="#f2c14e" stroke="#172b45" stroke-width="2.5" stroke-linejoin="round"/>
              </g>
            </g>
          </g>

          <!-- 3. Lake Creamery -->
          <g class="bldg" data-id="creamery" data-tier="0" transform="translate(386 498)">
            <g class="bldg__inner">
              <ellipse cx="0" cy="3" rx="40" ry="6.5" fill="#172b45" opacity=".16"/>
              <path d="M-11 -66 L0 -96 L11 -66 Z" fill="#e2a253" stroke="#172b45" stroke-width="3.5" stroke-linejoin="round"/>
              <path d="M-6 -78 l12 6 M-3 -87 l11 6" stroke="#172b45" stroke-width="2" opacity=".5"/>
              <circle cx="0" cy="-103" r="11" fill="#f6c9a8" stroke="#172b45" stroke-width="3.5"/>
              <circle cx="4" cy="-114" r="4.5" fill="#c9562a" stroke="#172b45" stroke-width="3"/>
              <g class="tier tier-2">
                <path d="M16 -66 L22 -84 L28 -66 Z" fill="#e2a253" stroke="#172b45" stroke-width="3" stroke-linejoin="round"/>
                <circle cx="22" cy="-88" r="6" fill="#fff4de" stroke="#172b45" stroke-width="3"/>
              </g>
              <rect x="-34" y="-52" width="68" height="52" rx="5" fill="#fbe8cf" stroke="#172b45" stroke-width="4"/>
              <rect x="-40" y="-66" width="80" height="16" rx="8" fill="#2f6f7e" stroke="#172b45" stroke-width="4"/>
              <path d="M-10 0 V-18 a10 10 0 0 1 20 0 V0 Z" fill="#2f6f7e" stroke="#172b45" stroke-width="3.5" stroke-linejoin="round"/>
              <circle cx="5" cy="-9" r="2" fill="#fff4de"/>
              <circle cx="-23" cy="-30" r="7.5" fill="#f6c768" stroke="#172b45" stroke-width="3.5"/>
              <path d="M-23 -37.5 v15 M-30.5 -30 h15" stroke="#172b45" stroke-width="2.5"/>
              <rect x="14" y="-28" width="14" height="28" rx="4" fill="#c8d8de" stroke="#172b45" stroke-width="3.5"/>
              <path d="M14 -20 h14" stroke="#172b45" stroke-width="2.5"/>
              <g class="tier tier-3">
                <path d="M34 -64 V-110" stroke="#172b45" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M34 -110 L55 -102 L34 -94 Z" fill="#c9562a" stroke="#172b45" stroke-width="3" stroke-linejoin="round"/>
              </g>
              <g class="win-glow"><circle cx="-23" cy="-30" r="8" fill="#ffe08a"/><rect x="13" y="-28" width="16" height="28" rx="4" fill="#ffe08a"/></g>
              <g class="tier tier-4">
                <rect x="-42" y="-20" width="14" height="20" rx="3" fill="#e3c188" stroke="#172b45" stroke-width="3.5"/>
                <path d="M-42 -12 H-28" stroke="#172b45" stroke-width="3"/>
              </g>
              <g class="tier tier-5">
                <path d="M-30 -66 L-23 -88 L-16 -66 Z" fill="#e2a253" stroke="#172b45" stroke-width="3" stroke-linejoin="round"/>
                <circle cx="-23" cy="-92" r="6.5" fill="#f6c9a8" stroke="#172b45" stroke-width="3"/>
                <rect x="-40" y="-84" width="80" height="16" rx="8" fill="#fbe8cf" stroke="#172b45" stroke-width="4"/>
              </g>
              <g class="tier tier-6">
                <rect x="-40" y="-66" width="80" height="16" rx="8" fill="none" stroke="#f2c14e" stroke-width="4"/>
                <path d="M34 -84 V-104" stroke="#172b45" stroke-width="3"/><path d="M34 -104 L52 -98 L34 -92 Z" fill="#f2c14e" stroke="#172b45" stroke-width="2.5" stroke-linejoin="round"/>
              </g>
            </g>
          </g>

          <!-- 4. Main Street Market -->
          <g class="bldg" data-id="market" data-tier="0" transform="translate(470 498)">
            <g class="bldg__inner">
              <ellipse cx="0" cy="3" rx="43" ry="7" fill="#172b45" opacity=".16"/>
              <rect x="-32" y="-102" width="64" height="24" rx="6" fill="#c9562a" stroke="#172b45" stroke-width="4"/>
              <rect x="-22" y="-94" width="14" height="8" rx="3" fill="#fff4de"/>
              <rect x="-4" y="-94" width="10" height="8" rx="3" fill="#fff4de"/>
              <rect x="10" y="-94" width="12" height="8" rx="3" fill="#fff4de"/>
              <rect x="-38" y="-70" width="76" height="70" rx="5" fill="#f6ecd8" stroke="#172b45" stroke-width="4"/>
              <rect x="-41" y="-76" width="82" height="16" rx="5" fill="#fff6e4" stroke="#172b45" stroke-width="4"/>
              <path d="M-30 -76 v16 M-18 -76 v16 M18 -76 v16 M30 -76 v16" stroke="#c9562a" stroke-width="7"/>
              <rect x="-32" y="-50" width="23" height="26" rx="3" fill="#f6c768" stroke="#172b45" stroke-width="3.5"/>
              <rect x="9" y="-50" width="23" height="26" rx="3" fill="#f6c768" stroke="#172b45" stroke-width="3.5"/>
              <circle cx="-26" cy="-24" r="4.5" fill="#d54a2c" stroke="#172b45" stroke-width="2.5"/>
              <circle cx="-15" cy="-24" r="4.5" fill="#8fb069" stroke="#172b45" stroke-width="2.5"/>
              <circle cx="15" cy="-24" r="4.5" fill="#e07a2f" stroke="#172b45" stroke-width="2.5"/>
              <circle cx="26" cy="-24" r="4.5" fill="#f2c14e" stroke="#172b45" stroke-width="2.5"/>
              <rect x="-6" y="-30" width="12" height="30" rx="3" fill="#2f6f7e" stroke="#172b45" stroke-width="3.5"/>
              <g class="tier tier-2">
                <rect x="-46" y="-16" width="16" height="16" rx="3" fill="#e3c188" stroke="#172b45" stroke-width="3.5"/>
                <rect x="30" y="-14" width="12" height="14" rx="3" fill="#e3c188" stroke="#172b45" stroke-width="3.5"/>
              </g>
              <g class="tier tier-3">
                <path d="M0 -102 V-132" stroke="#172b45" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M-40 -110 L40 -118" stroke="#172b45" stroke-width="3"/>
                <path d="M-36 -110 l6 8 l6 -8 M-18 -112 l6 8 l6 -8 M0 -114 l6 8 l6 -8 M18 -115 l6 8 l6 -8 M34 -117 l5 7 l5 -7" fill="#f2c14e" stroke="#172b45" stroke-width="2.5" stroke-linejoin="round"/>
              </g>
              <g class="win-glow"><rect x="-30" y="-48" width="19" height="22" rx="3" fill="#ffe08a"/><rect x="11" y="-48" width="19" height="22" rx="3" fill="#ffe08a"/></g>
              <g class="tier tier-4">
                <rect x="-48" y="-24" width="14" height="24" rx="3" fill="#e3c188" stroke="#172b45" stroke-width="3.5"/>
                <path d="M-48 -16 H-34" stroke="#172b45" stroke-width="3"/>
                <rect x="34" y="-20" width="14" height="20" rx="3" fill="#e3c188" stroke="#172b45" stroke-width="3.5"/>
                <path d="M34 -12 H48" stroke="#172b45" stroke-width="3"/>
              </g>
              <g class="tier tier-5">
                <rect x="-15" y="-162" width="30" height="42" rx="4" fill="#f6ecd8" stroke="#172b45" stroke-width="4"/>
                <path d="M-19 -162 L0 -180 L19 -162 Z" fill="#c9562a" stroke="#172b45" stroke-width="4" stroke-linejoin="round"/>
                <circle cx="0" cy="-143" r="8" fill="#f6c768" stroke="#172b45" stroke-width="3"/>
                <path d="M0 -143 V-148 M0 -143 H4" stroke="#172b45" stroke-width="2.5" stroke-linecap="round"/>
              </g>
              <g class="tier tier-6">
                <path d="M-41 -76 H41" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/>
                <path d="M0 -180 V-200" stroke="#172b45" stroke-width="3"/><path d="M0 -200 L16 -194 L0 -188 Z" fill="#f2c14e" stroke="#172b45" stroke-width="2.5" stroke-linejoin="round"/>
              </g>
            </g>
          </g>

`;
