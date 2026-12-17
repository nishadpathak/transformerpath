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
      "Model proportions are illustrative, not to scale or a manufacturing drawing. " +
        "Informational preview only - not a product certification or engineering sign-off."
    ];
  }

  var api = {
    COOLING_MODES: COOLING_MODES,
    TANK_TYPES: TANK_TYPES,
    normalizeDesign: normalizeDesign,
    deriveDimensions: deriveDimensions,
    summaryLines: summaryLines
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
    "Parametric 3D transformer preview. Drag to orbit, scroll or pinch to zoom.");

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
  ["core", "windings", "tapChanger", "bushings", "cooling", "tank"].forEach(function (key) {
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
    subsystems.tank.position.set(0, 0, 0);
    Object.keys(subsystems).forEach(function (key) {
      subsystems[key].visible = focusKey === "all" || key === focusKey || key === "tank";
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

  function buildTransformerFromDesign(design) {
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

    subsystems.tank.add(new THREE.Mesh(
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
  canvas.addEventListener("pointerdown", function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    var prev = pointers[e.pointerId];
    if (!prev) return;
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
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  function zoom(factor) {
    var len = Math.max(6, Math.min(40, camera.position.length() * factor));
    camera.position.setLength(len);
    camera.lookAt(0, 0, 0);
  }
  canvas.addEventListener("wheel", function (e) {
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
