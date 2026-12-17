/*
 * TransformerPath parametric 3D transformer builder.
 *
 * Adapted from the supplied standalone Three.js module (17 Dec 2026):
 * - Smart quotes fixed (the supplied copy used curly quotes as delimiters,
 *   which is invalid JS/HTML).
 * - No unpkg importmap / ES-module CDN: uses the self-hosted
 *   /vendor/three.min.js (global THREE) already used by power3d.html and
 *   explorer.html, so it loads under the site CSP script-src 'self'
 *   without adding a third-party script origin. OrbitControls addon is
 *   not vendored, so orbit/zoom is a small pointer implementation here.
 * - Summary is built with textContent, never innerHTML (no HTML injection
 *   from entered values).
 * - Raycasting (supplied click-to-brief code, adapted): meshes are
 *   tagged with their subsystem, a clean click (not an orbit drag,
 *   <= 6px movement, single pointer) raycasts visible meshes and
 *   opens the RFQ Readiness Brief modal for that part carrying only
 *   explicitly stated inputs. The transparent tank shell surrounds
 *   the assembly, so picking prefers the first non-tank hit and
 *   falls back to tankEnclosure only when nothing else is hit -
 *   otherwise the tank would intercept every click. No ES-module
 *   CDN / OrbitControls import; vendored THREE.Raycaster is used.
 * - Blank/invalid inputs stay "To confirm" and are never silently
 *   defaulted; the model then uses neutral illustrative proportions,
 *   labelled as such. Proportions are illustrative, not to scale.
 * Informational preview only - not a product certification or
 * engineering sign-off.
 */
(function (root) {
  "use strict";

  var COOLING_MODES = ["ONAN", "ONAF", "OFAF", "ODAF", "AN", "AF"];
  var TANK_TYPES = ["oil-immersed", "cast-resin"];

  function statedNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    var n = Number(value);
    return isFinite(n) && n > 0 ? n : null;
  }

  function normalizeDesign(design) {
    design = design || {};
    return {
      ratedMVA: statedNumber(design.ratedMVA),
      hvKV: statedNumber(design.hvKV),
      lvKV: statedNumber(design.lvKV),
      coolingMode: COOLING_MODES.indexOf(design.coolingMode) >= 0 ? design.coolingMode : null,
      tankType: TANK_TYPES.indexOf(design.tankType) >= 0 ? design.tankType : null,
      hasOLTC: design.hasOLTC === true || design.hasOLTC === "true" ? true
        : design.hasOLTC === false || design.hasOLTC === "false" ? false : null
    };
  }

  /*
   * Visual proportions only. Unstated inputs fall back to neutral
   * illustrative proportions for drawing; they are reported back as
   * null / "To confirm", never as assumed ratings.
   */
  function deriveDimensions(design) {
    var d = normalizeDesign(design);
    var mvaForScale = d.ratedMVA || 10;
    var hvForScale = d.hvKV || 33;
    var scaleFactor = Math.min(2.2, Math.max(0.75, Math.log10(mvaForScale + 1) * 0.85));
    var bushingHeight = Math.min(3.2, Math.max(0.8, 0.7 + hvForScale * 0.014));
    var radiatorCount = d.coolingMode === "ONAF" ? 5
      : d.coolingMode === "OFAF" || d.coolingMode === "ODAF" ? 6
      : d.coolingMode === "AN" || d.coolingMode === "AF" ? 0 : 3;
    return {
      design: d,
      tankW: 3.2 * scaleFactor,
      tankH: 3.4 * scaleFactor,
      tankD: 2.1 * scaleFactor,
      bushingHeight: bushingHeight,
      radiatorCount: radiatorCount
    };
  }

  /* Subsystem group key -> RFQ modal partKey (supplied naming). */
  var PART_KEYS = {
    core: "core", windings: "windings", tapChanger: "tapChanger",
    bushings: "bushings", cooling: "cooling", tank: "tankEnclosure",
    tankEnclosure: "tankEnclosure", insulationOil: "insulationOil"
  };

  var PART_LABELS = {
    core: "Core", windings: "Windings",
    tapChanger: "Tap-Changer (OLTC / Off-Circuit)", bushings: "Bushings",
    cooling: "Cooling System", insulationOil: "Insulating Liquid & Solid Insulation",
    tankEnclosure: "Tank & Enclosure"
  };

  function tooltipText(partKey) {
    var label = PART_LABELS[partKey];
    return label ? label + " \u2014 click for RFQ brief" : null;
  }

  /* A clean click, not an orbit/pan drag (supplied 6px threshold). */
  function isCleanClick(down, up, threshold) {
    if (!down || !up) return false;
    var limit = typeof threshold === "number" ? threshold : 6;
    return Math.hypot(up.x - down.x, up.y - down.y) <= limit;
  }

  function ndcFromPointer(clientX, clientY, rect) {
    if (!rect || !rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 2 - 1,
      y: -((clientY - rect.top) / rect.height) * 2 + 1
    };
  }

  /*
   * Pick the part from raycast hits (nearest first). The transparent
   * tank shell encloses everything, so prefer the first non-tank hit;
   * tankEnclosure is returned only when it is the sole hit. Unknown
   * or untagged hits are ignored - never guessed as core.
   */
  function pickPartKey(hits) {
    var fallback = null;
    for (var i = 0; i < (hits || []).length; i++) {
      var obj = hits[i] && hits[i].object;
      var key = obj && obj.userData && PART_KEYS[obj.userData.subsystem];
      if (!key) continue;
      if (key !== "tankEnclosure") return key;
      if (!fallback) fallback = key;
    }
    return fallback;
  }

  /* Only explicitly stated inputs travel into the brief. */
  function designContextForBrief(design) {
    var d = normalizeDesign(design);
    var ctx = {};
    if (d.ratedMVA !== null) ctx.ratedMVA = d.ratedMVA;
    if (d.hvKV !== null) ctx.hvKV = d.hvKV;
    if (d.lvKV !== null) ctx.lvKV = d.lvKV;
    if (d.coolingMode !== null) ctx.coolingMode = d.coolingMode;
    return ctx;
  }

  function summaryLines(design) {
    var d = normalizeDesign(design);
    function show(value, unit) { return value === null ? "To confirm" : value + unit; }
    return [
      "Stated inputs: rated power " + show(d.ratedMVA, " MVA") +
        ", HV " + show(d.hvKV, " kV") + ", LV " + show(d.lvKV, " kV") +
        ", cooling " + (d.coolingMode || "To confirm") +
        ", construction " + (d.tankType || "To confirm") +
        ", tap changer " + (d.hasOLTC === null ? "To confirm" : d.hasOLTC ? "OLTC" : "off-circuit / none") + ".",
      "To confirm before RFQ/design: standards basis (IEC vs IEEE/ANSI), impedance (%), " +
        "vector group, temperature-rise limits and basis, tap range, and required FAT/site tests.",
      "Click any 3D part (core, windings, tap-changer, bushings, cooling, tank) " +
        "to open the RFQ Readiness Brief with stated inputs and To confirm items; " +
        "dragging orbits instead. Keyboard alternative: isolate a subsystem above, " +
        "then use the RFQ brief builder button on this page.",
      "Model proportions are illustrative, not to scale or a manufacturing drawing. " +
        "Informational preview only - not a product certification or engineering sign-off."
    ];
  }

  var api = {
    COOLING_MODES: COOLING_MODES,
    TANK_TYPES: TANK_TYPES,
    normalizeDesign: normalizeDesign,
    deriveDimensions: deriveDimensions,
    summaryLines: summaryLines,
    PART_KEYS: PART_KEYS,
    isCleanClick: isCleanClick,
    ndcFromPointer: ndcFromPointer,
    pickPartKey: pickPartKey,
    designContextForBrief: designContextForBrief,
    PART_LABELS: PART_LABELS,
    tooltipText: tooltipText
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TPParametric3D = api;

  /* Browser viewer - only when the page and vendored THREE are present. */
  if (typeof document === "undefined" || typeof root.THREE === "undefined") return;
  var container = document.getElementById("canvas-wrap");
  if (!container) return;
  var THREE = root.THREE;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    container.textContent = "3D preview unavailable in this browser (WebGL). " +
      "The specification summary and guide links on this page remain available.";
    return;
  }

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  camera.position.set(11, 8, 12);
  camera.lookAt(0, 0, 0);
  renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-label",
    "Parametric 3D transformer preview. Drag to orbit, scroll or pinch to zoom, click a part to open its RFQ Readiness Brief.");

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  var dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
  dirLight.position.set(10, 18, 12);
  scene.add(dirLight);
  var grid = new THREE.GridHelper(24, 24, 0x334155, 0x1e293b);
  grid.position.y = -2.4;
  scene.add(grid);

  var assemblyRoot = new THREE.Group();
  scene.add(assemblyRoot);
  var subsystems = {};
  ["core", "windings", "tapChanger", "bushings", "cooling", "tankEnclosure"].forEach(function (key) {
    subsystems[key] = new THREE.Group();
    subsystems[key].userData.subsystem = key;
    assemblyRoot.add(subsystems[key]);
  });

  function clearGroup(group) {
    while (group.children.length > 0) {
      var child = group.children[0];
      group.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(function (m) { m.dispose(); });
        else child.material.dispose();
      }
    }
  }

  function applyExplodeAndFocus(factor, focusKey) {
    subsystems.core.position.set(0, 0, 0);
    subsystems.windings.position.set(0, factor * 1.4, 0);
    subsystems.bushings.position.set(0, factor * 2.5, 0);
    subsystems.tapChanger.position.set(factor * 2.2, 0, 0);
    subsystems.cooling.position.set(0, 0, -factor * 2.2);
    subsystems.tankEnclosure.position.set(0, 0, 0);
    Object.keys(subsystems).forEach(function (key) {
      subsystems[key].visible = focusKey === "all" || key === focusKey || key === "tankEnclosure";
    });
  }

  function updateSummary(design) {
    var el = document.getElementById("specSummary");
    if (!el) return;
    el.textContent = "";
    summaryLines(design).forEach(function (line) {
      var p = document.createElement("p");
      p.textContent = line;
      el.appendChild(p);
    });
  }

  var latestDesignContext = {};
  function tagSubsystemMeshes(group, subsystemKey) {
    group.traverse(function (obj) {
      if (obj.isMesh) obj.userData.subsystem = subsystemKey;
    });
  }

  function buildTransformerFromDesign(design) {
    if (typeof clearHover === "function") clearHover();
    latestDesignContext = design || {};
    Object.keys(subsystems).forEach(function (key) { clearGroup(subsystems[key]); });
    var dims = deriveDimensions(design);
    var d = dims.design;
    var castResin = d.tankType === "cast-resin";

    var coreMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.35 });
    var hvCoilMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.5, roughness: 0.35 });
    var lvCoilMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.45, roughness: 0.4 });
    var tankMat = new THREE.MeshStandardMaterial({
      color: castResin ? 0xb14a38 : 0x3b82f6, transparent: true,
      opacity: castResin ? 0.16 : 0.24, roughness: 0.25
    });
    var oltcMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.3, roughness: 0.5 });
    var bushingMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2 });
    var radMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 });

    var limbH = dims.tankH * 0.68;
    var limbR = 0.24 * (dims.tankW / 3.2);
    [-1.05, 0, 1.05].forEach(function (xMul) {
      var cx = xMul * (dims.tankW * 0.26);
      var limb = new THREE.Mesh(new THREE.CylinderGeometry(limbR, limbR, limbH, 20), coreMat);
      limb.position.set(cx, 0, 0);
      subsystems.core.add(limb);
      var lvCoil = new THREE.Mesh(
        new THREE.CylinderGeometry(limbR * 1.35, limbR * 1.35, limbH * 0.82, 24, 1, true), lvCoilMat);
      lvCoil.position.set(cx, 0, 0);
      var hvCoil = new THREE.Mesh(
        new THREE.CylinderGeometry(limbR * 1.85, limbR * 1.85, limbH * 0.82, 24, 1, true), hvCoilMat);
      hvCoil.position.set(cx, 0, 0);
      subsystems.windings.add(lvCoil);
      subsystems.windings.add(hvCoil);
    });
    var yokeGeo = new THREE.BoxGeometry(dims.tankW * 0.72, limbR * 1.4, limbR * 1.5);
    var topYoke = new THREE.Mesh(yokeGeo, coreMat);
    topYoke.position.set(0, limbH / 2 + limbR * 0.5, 0);
    var botYoke = new THREE.Mesh(yokeGeo, coreMat);
    botYoke.position.set(0, -limbH / 2 - limbR * 0.5, 0);
    subsystems.core.add(topYoke);
    subsystems.core.add(botYoke);

    subsystems.tankEnclosure.add(new THREE.Mesh(
      new THREE.BoxGeometry(dims.tankW, dims.tankH, dims.tankD), tankMat));

    var topY = dims.tankH / 2;
    [-1.05, 0, 1.05].forEach(function (xMul) {
      var hvBushing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.16, dims.bushingHeight, 16), bushingMat);
      hvBushing.position.set(xMul * (dims.tankW * 0.25),
        topY + dims.bushingHeight / 2, -dims.tankD * 0.22);
      var lvH = Math.max(0.55, dims.bushingHeight * 0.65);
      var lvBushing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.13, lvH, 16), bushingMat);
      lvBushing.position.set(xMul * (dims.tankW * 0.25), topY + lvH / 2, dims.tankD * 0.22);
      subsystems.bushings.add(hvBushing);
      subsystems.bushings.add(lvBushing);
    });

    if (d.hasOLTC) {
      var turret = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, dims.tankH * 0.72, 18), oltcMat);
      turret.position.set(dims.tankW / 2 + 0.36, 0.2, 0);
      subsystems.tapChanger.add(turret);
    }

    if (!castResin) {
      for (var i = 0; i < dims.radiatorCount; i++) {
        var offsetX = dims.radiatorCount > 1
          ? ((i - (dims.radiatorCount - 1) / 2) / (dims.radiatorCount - 1)) * (dims.tankW * 0.68)
          : 0;
        var panel = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, dims.tankH * 0.72, 0.75), radMat);
        panel.position.set(offsetX, -0.1, -dims.tankD / 2 - 0.42);
        subsystems.cooling.add(panel);
      }
    }

    Object.keys(subsystems).forEach(function (key) {
      tagSubsystemMeshes(subsystems[key], key);
    });
    var explodeEl = document.getElementById("explode");
    var focusEl = document.getElementById("focusPart");
    applyExplodeAndFocus(
      explodeEl ? Number(explodeEl.value) || 0 : 0,
      focusEl ? focusEl.value || "all" : "all");
    updateSummary(design);
  }
  api.buildTransformerFromDesign = buildTransformerFromDesign;

  function readDesign() {
    function val(id) { var el = document.getElementById(id); return el ? el.value : ""; }
    return {
      ratedMVA: val("mva"), hvKV: val("hv"), lvKV: val("lv"),
      coolingMode: val("cooling"), tankType: val("tankType"), hasOLTC: val("oltc")
    };
  }

  var rebuildBtn = document.getElementById("rebuildBtn");
  if (rebuildBtn) rebuildBtn.addEventListener("click", function () {
    buildTransformerFromDesign(readDesign());
  });
  var explodeEl = document.getElementById("explode");
  var focusEl = document.getElementById("focusPart");
  function onViewChange() {
    applyExplodeAndFocus(
      explodeEl ? Number(explodeEl.value) || 0 : 0,
      focusEl ? focusEl.value || "all" : "all");
  }
  if (explodeEl) explodeEl.addEventListener("input", onViewChange);
  if (focusEl) focusEl.addEventListener("change", onViewChange);

  /* Minimal orbit/zoom (OrbitControls addon is not vendored). */
  var pointers = {};
  var lastPinch = 0;
  var canvas = renderer.domElement;
  canvas.style.touchAction = "none";
  var raycaster = new THREE.Raycaster();
  var pointerDownPos = null;
  var pointerDownId = null;
  var multiTouch = false;

  function openBriefForPart(partKey) {
    clearHover();
    var ctx = designContextForBrief(latestDesignContext);
    if (typeof root.openRfqReadinessBriefModal === "function") {
      root.openRfqReadinessBriefModal(partKey, ctx);
      return true;
    }
    var overlay = document.querySelector("[data-rfq-modal]");
    if (overlay && typeof overlay.tpOpen === "function") {
      overlay.tpOpen(partKey, ctx, canvas);
      return true;
    }
    /* Modal not loaded: isolate the clicked subsystem instead of
     * doing nothing, so the click still has a visible effect. */
    var focus = document.getElementById("focusPart");
    if (focus) {
      focus.value = partKey;
      onViewChange();
    }
    return false;
  }
  api.openBriefForPart = openBriefForPart;

  function pickPartAt(clientX, clientY) {
    var ndc = ndcFromPointer(clientX, clientY, canvas.getBoundingClientRect());
    if (!ndc) return null;
    raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
    var visibleMeshes = [];
    Object.keys(subsystems).forEach(function (key) {
      if (!subsystems[key].visible) return;
      subsystems[key].traverse(function (child) {
        if (child.isMesh && child.userData.subsystem) visibleMeshes.push(child);
      });
    });
    return pickPartKey(raycaster.intersectObjects(visibleMeshes, false));
  }
  api.pickPartAt = pickPartAt;

  /* Hover tooltip + subsystem highlight (mouse/pen only; touch uses
   * tap-to-open). Highlight restores original material state exactly;
   * tooltip is visual only - keyboard users isolate via the select. */
  var tooltip = document.createElement("div");
  tooltip.className = "tp-3d-tooltip";
  tooltip.setAttribute("aria-hidden", "true");
  tooltip.hidden = true;
  container.appendChild(tooltip);
  var hoveredKey = null;
  var highlighted = [];
  var hoverRaf = 0;
  var hoverPos = null;

  function clearHover() {
    highlighted.forEach(function (entry) {
      if (entry.mat.emissive) {
        entry.mat.emissive.setHex(entry.emissiveHex);
        entry.mat.emissiveIntensity = entry.emissiveIntensity;
      }
      entry.mat.opacity = entry.opacity;
    });
    highlighted = [];
    hoveredKey = null;
    if (tooltip) tooltip.hidden = true;
    if (canvas) canvas.style.cursor = "";
  }
  api.clearHover = clearHover;

  function applyHover(partKey, clientX, clientY) {
    if (partKey !== hoveredKey) {
      clearHover();
      if (!partKey) return;
      hoveredKey = partKey;
      var seen = [];
      var group = subsystems[partKey];
      if (group) group.traverse(function (obj) {
        if (!obj.isMesh || !obj.material) return;
        (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(function (mat) {
          if (seen.indexOf(mat) >= 0) return;
          seen.push(mat);
          highlighted.push({
            mat: mat,
            emissiveHex: mat.emissive ? mat.emissive.getHex() : 0,
            emissiveIntensity: mat.emissiveIntensity,
            opacity: mat.opacity
          });
          if (mat.emissive) {
            mat.emissive.setHex(0x1d4ed8);
            mat.emissiveIntensity = 0.55;
          }
          if (mat.transparent) mat.opacity = Math.min(0.5, mat.opacity + 0.18);
        });
      });
      tooltip.textContent = tooltipText(partKey) || "";
      canvas.style.cursor = "pointer";
    }
    if (!partKey) return;
    var rect = container.getBoundingClientRect();
    var x = Math.min(clientX - rect.left + 14, Math.max(0, rect.width - 220));
    var y = Math.min(clientY - rect.top + 14, Math.max(0, rect.height - 44));
    tooltip.style.left = Math.max(0, x) + "px";
    tooltip.style.top = Math.max(0, y) + "px";
    tooltip.hidden = false;
  }
  api.applyHover = applyHover;

  function scheduleHover(e) {
    hoverPos = { x: e.clientX, y: e.clientY };
    if (hoverRaf) return;
    hoverRaf = root.requestAnimationFrame(function () {
      hoverRaf = 0;
      if (!hoverPos) return;
      applyHover(pickPartAt(hoverPos.x, hoverPos.y), hoverPos.x, hoverPos.y);
    });
  }

  canvas.addEventListener("pointerdown", function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(pointers).length > 1) multiTouch = true;
    else {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      pointerDownId = e.pointerId;
      multiTouch = false;
    }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    var prev = pointers[e.pointerId];
    if (!prev) {
      if (e.pointerType === "mouse" || e.pointerType === "pen") scheduleHover(e);
      return;
    }
    clearHover(); /* dragging to orbit: no tooltip/highlight */
    var ids = Object.keys(pointers);
    if (ids.length === 2) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinch > 0 && dist > 0) zoom(lastPinch / dist);
      lastPinch = dist;
      return;
    }
    assemblyRoot.rotation.y += (e.clientX - prev.x) * 0.01;
    assemblyRoot.rotation.x = Math.max(-1.1, Math.min(1.1,
      assemblyRoot.rotation.x + (e.clientY - prev.y) * 0.01));
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
  });
  function endPointer(e) { delete pointers[e.pointerId]; lastPinch = 0; }
  canvas.addEventListener("pointerup", function (e) {
    var cleanClick = !multiTouch && e.pointerId === pointerDownId &&
      isCleanClick(pointerDownPos, { x: e.clientX, y: e.clientY });
    endPointer(e);
    pointerDownPos = null;
    pointerDownId = null;
    multiTouch = false;
    if (!cleanClick) return; /* orbit/pan drag or pinch: not a part click */
    var partKey = pickPartAt(e.clientX, e.clientY);
    if (partKey) openBriefForPart(partKey);
  });
  canvas.addEventListener("pointerleave", function () {
    hoverPos = null;
    clearHover();
  });
  canvas.addEventListener("pointercancel", function (e) {
    endPointer(e);
    pointerDownPos = null;
    pointerDownId = null;
    multiTouch = false;
  });
  function zoom(factor) {
    var len = Math.max(6, Math.min(40, camera.position.length() * factor));
    camera.position.setLength(len);
    camera.lookAt(0, 0, 0);
  }
  canvas.addEventListener("wheel", function (e) {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.1 : 0.9);
  }, { passive: false });

  function resize() {
    var w = container.clientWidth || 640;
    var h = container.clientHeight || 480;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  root.addEventListener("resize", resize);
  resize();

  buildTransformerFromDesign(readDesign());

  (function animate() {
    root.requestAnimationFrame(animate);
    renderer.render(scene, camera);
  })();
})(typeof window !== "undefined" ? window : globalThis);
