import { useState } from "react";
import AvatarScene from "./AvatarScene.jsx";

export default function App() {
  const [avatar, setAvatar] = useState("female");

  // Arm rotation state
  const [leftArm, setLeftArm] = useState({ x: 0, y: 0, z: 0 });
  const [rightArm, setRightArm] = useState({ x: 0, y: 0, z: 0 });

  // Elbow rotation state
  const [leftElbow, setLeftElbow] = useState({ x: 0, y: 0, z: 0 });
  const [rightElbow, setRightElbow] = useState({ x: 0, y: 0, z: 0 });

  const [expressionInput, setExpressionInput] = useState(""); // renamed from 'expression'

  const switchAvatar = (gender) => {
    if (window.setGender) {
      window.setGender(gender);
      setAvatar(gender);
    }
  };

  const setExpression = (expression) => {
    if (window.setExpression) {
      window.setExpression(expression);
    }
  };

  const speak = () => {
    if (window.playSpeech) window.playSpeech();
  };

  // Update arm rotation in scene
  const updateArm = (side, axis, value) => {
    const setter = side === "left" ? setLeftArm : setRightArm;
    const state = side === "left" ? leftArm : rightArm;
    const newState = { ...state, [axis]: value };
    setter(newState);
    if (window.setArmRotation) window.setArmRotation(side, newState);
  };

  // Update elbow rotation in scene
  const updateElbow = (side, axis, value) => {
    const setter = side === "left" ? setLeftElbow : setRightElbow;
    const state = side === "left" ? leftElbow : rightElbow;
    const newState = { ...state, [axis]: value };
    setter(newState);
    if (window.setElbowRotation) window.setElbowRotation(side, newState);
  };

  const handleInputChange = (e) => {
    setExpressionInput(e.target.value);
  };

  const handleInputKeyDown = (e) => {
    if (e.key === "Enter") {
      if (window.setExpression) {
        window.setExpression(expressionInput.trim().toLowerCase());
      }
      // Text-to-speech with lipsync: speak the input and trigger lipsync on Avatar
      if (expressionInput.trim()) {
        const utter = new window.SpeechSynthesisUtterance(expressionInput.trim());
        window.speechSynthesis.cancel(); // Stop any previous speech

        // --- LIP SYNC: Animate mouth during speech ---
        utter.onstart = () => {
          if (window.startLipSync) window.startLipSync();
        };
        utter.onend = () => {
          if (window.stopLipSync) window.stopLipSync();
        };

        window.speechSynthesis.speak(utter);
      }
    }
  };

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        }}
      >
        {/* Avatar Switch */}
        <button onClick={() => switchAvatar("female")}>
          Female Avatar
        </button>
        <button onClick={() => switchAvatar("male")}>
          Male Avatar
        </button>

        <hr />

        {/* Facial Expressions */}
        <button onClick={() => setExpression("happy")}>Happy</button>
        <button onClick={() => setExpression("angry")}>Angry</button>
        <button onClick={() => setExpression("neutral")}>Neutral</button>

        <hr />

        {/* Speech */}
        <button onClick={speak}>Speak</button>

        <hr />

        {/* Arm Rotation Sliders */}
        <div>
          <div><b>Left Arm Rotation</b></div>
          {["x", "y", "z"].map(axis => (
            <div key={axis}>
              <label>{axis.toUpperCase()}: </label>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.01}
                value={leftArm[axis]}
                onChange={e => updateArm("left", axis, parseFloat(e.target.value))}
              />
              <span>{leftArm[axis].toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div>
          <div><b>Right Arm Rotation</b></div>
          {["x", "y", "z"].map(axis => (
            <div key={axis}>
              <label>{axis.toUpperCase()}: </label>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.01}
                value={rightArm[axis]}
                onChange={e => updateArm("right", axis, parseFloat(e.target.value))}
              />
              <span>{rightArm[axis].toFixed(2)}</span>
            </div>
          ))}
        </div>

        <hr />
        {/* Elbow Rotation Sliders */}
        <div>
          <div><b>Left Elbow Rotation</b></div>
          {["x", "y", "z"].map(axis => (
            <div key={axis}>
              <label>{axis.toUpperCase()}: </label>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.01}
                value={leftElbow[axis]}
                onChange={e => updateElbow("left", axis, parseFloat(e.target.value))}
              />
              <span>{leftElbow[axis].toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div>
          <div><b>Right Elbow Rotation</b></div>
          {["x", "y", "z"].map(axis => (
            <div key={axis}>
              <label>{axis.toUpperCase()}: </label>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.01}
                value={rightElbow[axis]}
                onChange={e => updateElbow("right", axis, parseFloat(e.target.value))}
              />
              <span>{rightElbow[axis].toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 40,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <input
          type="text"
          value={expressionInput}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          placeholder="Type an expression (e.g. happy, angry, neutral)..."
          style={{
            padding: "14px 24px",
            fontSize: "1.2rem",
            borderRadius: "24px",
            border: "none",
            outline: "none",
            background: "rgba(255,255,255,0.5)",
            boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
            backdropFilter: "blur(8px)",
            color: "#333",
            fontWeight: 500,
            width: "320px",
            marginTop: "12px",
            transition: "box-shadow 0.2s",
          }}
        />
      </div>
      <AvatarScene />
    </>
  );
}
