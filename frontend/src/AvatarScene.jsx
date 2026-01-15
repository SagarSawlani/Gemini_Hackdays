import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";

export default function AvatarScene() {
  const mountRef = useRef();

  // --- FIX: Move interactive click handler inside main useEffect ---
  useEffect(() => {
    /* ================= SCENE ================= */
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xFFFFFF);

    // --- Pink Aura Gradient ---
    function createAuraTexture(size = 512, color = "#ff4da6") {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      const gradient = ctx.createRadialGradient(
        size / 2, size / 2, size * 0.1,
        size / 2, size / 2, size * 0.5
      );
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "rgba(255,77,166,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      return texture;
    }

    // Add aura mesh behind avatar
    const auraGeometry = new THREE.CircleGeometry(1.2, 64);
    const auraMaterial = new THREE.MeshBasicMaterial({
      map: createAuraTexture(512, "#ff4da6"),
      transparent: true,
      depthWrite: false,
    });
    const auraMesh = new THREE.Mesh(auraGeometry, auraMaterial);
    auraMesh.position.set(0, 1.2, -0.3); // Slightly behind avatar's head
    auraMesh.renderOrder = -1; // Render behind avatar
    scene.add(auraMesh);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 1.60, 1.25);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mountRef.current.appendChild(renderer.domElement);

    /* ================= LIGHTS ================= */
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));

    const white = new THREE.PointLight(0xffffff, 0.8, 10);
    white.position.set(0, 1.5, 0.5);
    scene.add(white);

    /* ================= AVATAR ================= */
    const avatarGroup = new THREE.Group();
    scene.add(avatarGroup);

    let headMesh, teethMesh;
    let neck, spine, leftArm, rightArm;
    let leftElbow, rightElbow;
    let headMorphs = {};
    let loaded = false;

    // Arm rotation control state
    let armRotation = {
      left: { x: 1.37, y: 0, z: 0 },   // <-- set initial x to 1.37
      right: { x: 1.37, y: 0, z: 0 },  // <-- set initial x to 1.37
    };

    window.setArmRotation = (side, rot) => {
      armRotation[side] = { ...rot };
    };

    let currentGender = "female";

    const loader = new GLTFLoader();

    function loadAvatar(gender) {
      avatarGroup.clear();
      loaded = false;

      loader.load(
        `/models/avatar-${gender}.glb`,
        (gltf) => {
          const avatar = gltf.scene;
          avatarGroup.add(avatar);

          avatar.traverse((obj) => {
            if (!obj.isSkinnedMesh) return;

            obj.frustumCulled = false;
            obj.material = obj.material.clone();
            obj.material.skinning = true;
            obj.material.morphTargets = true;

            if (obj.name === "Wolf3D_Head") {
              headMesh = obj;
              headMorphs = obj.morphTargetDictionary;

              neck = obj.skeleton.bones.find((b) =>
                b.name.toLowerCase().includes("neck")
              );
              spine = obj.skeleton.bones.find((b) =>
                b.name.toLowerCase().includes("spine")
              );
            }

            if (obj.name === "Wolf3D_Teeth") teethMesh = obj;

            if (obj.skeleton) {
              leftArm = obj.skeleton.bones.find((b) =>
                b.name.toLowerCase().includes("leftarm")
              );
              rightArm = obj.skeleton.bones.find((b) =>
                b.name.toLowerCase().includes("rightarm")
              );
              // Try to find elbow joints (lower arm)
              leftElbow = obj.skeleton.bones.find((b) =>
                b.name.toLowerCase().includes("leftforearm") ||
                b.name.toLowerCase().includes("leftelbow") ||
                b.name.toLowerCase().includes("lowerarm_l")
              );
              rightElbow = obj.skeleton.bones.find((b) =>
                b.name.toLowerCase().includes("rightforearm") ||
                b.name.toLowerCase().includes("rightelbow") ||
                b.name.toLowerCase().includes("lowerarm_r")
              );
            }
          });

          loaded = true;
          console.log(`✅ ${gender} avatar loaded`);
        }
      );
    }

    loadAvatar(currentGender);

    /* ================= GLOBAL CONTROLS ================= */
    window.setGender = (g) => {
      if (g !== currentGender) {
        currentGender = g;
        loadAvatar(g);
      }
    };

    window.setExpression = (name) => {
      if (!headMesh) return;

      const presets = {
        neutral: {},
        happy: {
          mouthSmileLeft: 1,
          mouthSmileRight: 1,
          cheekSquintLeft: 0.3,
          cheekSquintRight: 0.3,
          eyeSquintLeft: 0.15,
          eyeSquintRight: 0.15,
        },
        angry: {
          browDownLeft: 0.7,
          browDownRight: 0.7,
          mouthFrownLeft: 0.7,
          mouthFrownRight: 0.7,
          eyeSquintLeft: 0.2,
          eyeSquintRight: 0.2,
        },
      };

      // Reset all morph targets to 0
      if (headMesh.morphTargetInfluences && headMorphs) {
        Object.values(headMorphs).forEach(
          (i) => (headMesh.morphTargetInfluences[i] = 0)
        );
      }

      const expr = presets[name] || {};
      Object.entries(expr).forEach(([k, v]) => {
        if (headMorphs[k] !== undefined)
          headMesh.morphTargetInfluences[headMorphs[k]] = v;
      });
    };

    /* ================= AUDIO / LIP SYNC ================= */
    const audioCtx = new AudioContext();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    const data = new Uint8Array(analyser.frequencyBinCount);

    let isSpeaking = false;
    let speechTimeout = null;

    window.playSpeech = async () => {
      await audioCtx.resume();
      const res = await fetch("/audio/speech.wav");
      const buffer = await audioCtx.decodeAudioData(await res.arrayBuffer());
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      src.start();

      // Mark speaking as true for the duration of the audio
      isSpeaking = true;
      if (speechTimeout) clearTimeout(speechTimeout);
      speechTimeout = setTimeout(() => {
        isSpeaking = false;
      }, buffer.duration * 1000);
    };

    /* ================= CURSOR ================= */
    // Use normalized device coordinates (-1 to 1)
    const cursor = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener("mousemove", (e) => {
      // Centered at (0,0), left/right/top/bottom are -1/1
      cursor.tx = ((e.clientX / window.innerWidth) * 2 - 1);
      cursor.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    });

    /* ================= ANIMATION ================= */
    let t = 0;
    let blinkTimer = 0;
    let blinkInterval = 2 + Math.random() * 2; // seconds
    let blinkValue = 0;
    let blinking = false;

    // Interactive action state
    let interactiveActive = false;
    let interactiveTimer = 0;
    let prevExpression = "neutral";

    // Listen for click events (must be inside useEffect, not another hook)
    const handleClick = () => {
      interactiveActive = true;
      interactiveTimer = 0;
      prevExpression = window.currentExpression || "neutral";
      window.setExpression && window.setExpression("happy");
    };
    window.addEventListener("click", handleClick);

    // Elbow rotation control state
    let elbowRotation = {
      left: { x: 0, y: 0, z: 0 },
      right: { x: 0, y: 0, z: 0 },
    };

    window.setElbowRotation = (side, rot) => {
      elbowRotation[side] = { ...rot };
    };

    function animate() {
      requestAnimationFrame(animate);
      t += 0.01;

      // Make cursor tracking more direct and snappy
      cursor.x += (cursor.tx - cursor.x) * 0.25;
      cursor.y += (cursor.ty - cursor.y) * 0.25;

      /* --- Lip Sync --- */
      let speakingNow = false;
      if (loaded && headMesh && teethMesh) {
        analyser.getByteFrequencyData(data);
        const energy = data.reduce((a, b) => a + b, 0) / data.length;
        const v = THREE.MathUtils.clamp(energy / 130, 0, 1);

        if (headMorphs.viseme_aa !== undefined)
          headMesh.morphTargetInfluences[headMorphs.viseme_aa] = v * 0.7;
        if (headMorphs.viseme_O !== undefined)
          headMesh.morphTargetInfluences[headMorphs.viseme_O] = v * 0.4;

        // If there's significant energy, consider speaking
        if (v > 0.05) speakingNow = true;
      }

      // Keep isSpeaking true if playSpeech was called, but also fallback to analyser
      if (speakingNow) isSpeaking = true;
      else if (!speechTimeout) isSpeaking = false;

      /* --- Head / Cursor Tracking --- */
      if (neck) {
        let targetY, targetX;
        if (isSpeaking) {
          targetY = Math.sin(t * 0.6) * 0.05;
          targetX = Math.sin(t * 0.8) * 0.04 + 0.25; // Look further below when speaking
        } else {
          // Less sensitive direct mapping, limited to natural range
          targetY = cursor.x * 0.6;
          targetX = (-cursor.y+0.5) * 0.4;
        }
        neck.rotation.y += (targetY - neck.rotation.y) * 0.35;
        neck.rotation.x += (targetX - neck.rotation.x) * 0.35;
      }

      /* --- Eye Movement (Cursor Tracking) --- */
      if (headMesh && headMorphs) {
        let eyeH = 0, eyeV = 0;
        if (!isSpeaking) {
          // Direct mapping, limited to morph range
          eyeH = THREE.MathUtils.clamp(cursor.x, -1, 1);
          eyeV = THREE.MathUtils.clamp(cursor.y, -1, 1);
        }
        if (headMorphs.eyeLookInLeft !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookInLeft] = Math.max(0, -eyeH);
        if (headMorphs.eyeLookOutLeft !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookOutLeft] = Math.max(0, eyeH);
        if (headMorphs.eyeLookInRight !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookInRight] = Math.max(0, eyeH);
        if (headMorphs.eyeLookOutRight !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookOutRight] = Math.max(0, -eyeH);
        if (headMorphs.eyeLookUpLeft !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookUpLeft] = Math.max(0, -eyeV);
        if (headMorphs.eyeLookDownLeft !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookDownLeft] = Math.max(0, eyeV);
        if (headMorphs.eyeLookUpRight !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookUpRight] = Math.max(0, -eyeV);
        if (headMorphs.eyeLookDownRight !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeLookDownRight] = Math.max(0, eyeV);
      }

      /* --- Blinking --- */
      if (headMesh && headMorphs) {
        const delta = 0.016; // ~60fps
        blinkTimer += delta;

        if (!blinking && blinkTimer > blinkInterval) {
          blinking = true;
          blinkTimer = 0;
        }

        if (blinking) {
          blinkValue += 0.25;
          if (blinkValue >= 1) blinkValue = 1;
        } else {
          blinkValue -= 0.08;
          if (blinkValue <= 0) blinkValue = 0;
        }

        if (blinking && blinkValue >= 1) {
          blinking = false;
          blinkInterval = 2 + Math.random() * 2;
        }

        // Set blink morphs
        if (headMorphs.eyeBlinkLeft !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeBlinkLeft] = blinkValue;
        if (headMorphs.eyeBlinkRight !== undefined)
          headMesh.morphTargetInfluences[headMorphs.eyeBlinkRight] = blinkValue;
      }

      /* --- Idle Breathing --- */
      if (spine) {
        spine.rotation.x = Math.sin(t * 0.8) * 0.03;
        spine.rotation.y = cursor.x * 0.3;
      }

      /* --- Natural Hands (arms down) --- */
      if (leftArm && rightArm && !interactiveActive) {
        leftArm.rotation.x = armRotation.left.x;
        leftArm.rotation.y = armRotation.left.y;
        leftArm.rotation.z = armRotation.left.z;
        rightArm.rotation.x = armRotation.right.x;
        rightArm.rotation.y = armRotation.right.y;
        rightArm.rotation.z = armRotation.right.z;
      }

      /* --- Interactive Action (Raise and Wave Right Arm, Palm Facing User) --- */
      if (interactiveActive && rightArm && rightElbow) {
        // Raise right upper arm vertically up
        rightArm.rotation.x += ((-Math.PI / 2) - rightArm.rotation.x) * 0.18; // -90deg up
        rightArm.rotation.y += ((0) - rightArm.rotation.y) * 0.18;
        rightArm.rotation.z += ((0) - rightArm.rotation.z) * 0.18;

        // Rotate forearm so palm faces user (z axis ~ Math.PI/2)
        rightElbow.rotation.x += ((0.8 + 0.5 * Math.sin(t * 5)) - rightElbow.rotation.x) * 0.2; // wave
        rightElbow.rotation.y += ((0) - rightElbow.rotation.y) * 0.2;
        rightElbow.rotation.z += ((Math.PI / 2) - rightElbow.rotation.z) * 0.2; // palm facing user

        // Gentle smile
        if (headMesh && headMorphs) {
          if (headMorphs.mouthSmileLeft !== undefined)
            headMesh.morphTargetInfluences[headMorphs.mouthSmileLeft] = 0.3;
          if (headMorphs.mouthSmileRight !== undefined)
            headMesh.morphTargetInfluences[headMorphs.mouthSmileRight] = 0.3;
        }
        interactiveTimer += 0.016;
        // Restore after 1 second
        if (interactiveTimer > 1) {
          interactiveActive = false;
          window.setExpression && window.setExpression(prevExpression);
        }
      }

      /* --- Elbow Rotation (testing) --- */
      if (leftElbow && rightElbow && !interactiveActive) {
        leftElbow.rotation.x = elbowRotation.left.x;
        leftElbow.rotation.y = elbowRotation.left.y;
        leftElbow.rotation.z = elbowRotation.left.z;
        rightElbow.rotation.x = elbowRotation.right.x;
        rightElbow.rotation.y = elbowRotation.right.y;
        rightElbow.rotation.z = elbowRotation.right.z;
      }

      renderer.render(scene, camera);
    }

    animate();

    /* ================= CLEANUP ================= */
    return () => {
      renderer.dispose();
      mountRef.current.removeChild(renderer.domElement);
      window.removeEventListener("click", handleClick); // cleanup
    };
  }, []);

  return <div ref={mountRef} />;
}

