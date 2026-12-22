
import React, { useEffect, useState } from "react";
import "./App.css";
import { getAuth, onAuthStateChanged } from "firebase/auth";

const API_URL = "http://127.0.0.1:5000";

function MoodTracker({ onMoodSaved }) {
  const [selectedMood, setSelectedMood] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [savedMoods, setSavedMoods] = useState([]);
  const [loading, setLoading] = useState(false);

  const moods = [
    { name: "Happy", emoji: "😊", color: "#facc15" },
    { name: "Calm", emoji: "😌", color: "#22c55e" },
    { name: "Neutral", emoji: "😐", color: "#94a3b8" },
    { name: "Sad", emoji: "😔", color: "#3b82f6" },
    { name: "Anxious", emoji: "😟", color: "#f59e0b" },
    { name: "Angry", emoji: "😠", color: "#ef4444" },
    { name: "Fear", emoji: "😨", color: "#a855f7" },
  ];

  // LOAD MOODS FROM POSTGRESQL
  const loadMoods = async (user) => {
    if (!user) {
      setSavedMoods([]);
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/moods/${user.uid}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to load moods");
      }

      setSavedMoods(data.moods || []);
    } catch (error) {
      console.error("LOAD MOODS ERROR:", error);
    }
  };

  // LOAD MOODS AFTER FIREBASE LOGIN
  useEffect(() => {
    const auth = getAuth();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      loadMoods(user);
    });

    return () => unsubscribe();
  }, []);

  // LISTEN FOR MOOD UPDATES FROM OTHER COMPONENTS
  useEffect(() => {
    const handleMoodUpdated = (event) => {
      const user = getAuth().currentUser;

      if (user) {
        if (event.detail) {
          setSavedMoods((previous) => {
            const exists = previous.some(
              (item) => String(item.id) === String(event.detail.id)
            );

            if (exists) return previous;

            return [event.detail, ...previous];
          });
        } else {
          loadMoods(user);
        }
      }
    };

    window.addEventListener("moodUpdated", handleMoodUpdated);

    return () => {
      window.removeEventListener("moodUpdated", handleMoodUpdated);
    };
  }, []);

  // SAVE MOOD AND OPEN AI WELLNESS
  const saveMood = async () => {
    if (!selectedMood) {
      setMessage("Please select your mood first.");
      return;
    }

    const user = getAuth().currentUser;

    if (!user) {
      setMessage("Please login first.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const moodToSave = selectedMood;
      const noteToSave = note.trim();

      // SAVE MOOD TO POSTGRESQL
      const response = await fetch(`${API_URL}/moods`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firebase_uid: user.uid,
          mood: moodToSave,
          note: noteToSave,
          source: "mood",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to save mood");
      }

      // PREPARE SAVED MOOD
      const newMood = {
        id: data.mood?.id || Date.now(),
        firebase_uid: user.uid,
        mood: moodToSave,
        note: noteToSave,
        source: "mood",
        created_at:
          data.mood?.created_at || new Date().toISOString(),
      };

      // UPDATE MOOD HISTORY
      setSavedMoods((previous) => [
        newMood,
        ...previous,
      ]);

      // NOTIFY OTHER COMPONENTS
      window.dispatchEvent(
        new CustomEvent("moodUpdated", {
          detail: newMood,
        })
      );

      // SEND SAVED MOOD TO APP.JSX
      if (typeof onMoodSaved === "function") {
        onMoodSaved(newMood);
      } else {
        console.error(
          "onMoodSaved callback is missing. Check App.jsx."
        );
      }

      // CLEAR FORM
      setSelectedMood("");
      setNote("");

      setMessage(
        "Mood saved successfully! Opening AI Wellness 💙"
      );

    } catch (error) {
      console.error("SAVE MOOD ERROR:", error);

      setMessage(
        error.message || "Could not save your mood. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // GET MOOD DETAILS
  const getMoodDetails = (mood) => {
    return (
      moods.find(
        (item) =>
          item.name.toLowerCase() ===
          String(mood).toLowerCase()
      ) || {
        name: mood,
        emoji: "💙",
        color: "#3b82f6",
      }
    );
  };

  return (
    <div className="mood-page">

      <div className="mood-header">
        <h2>How are you feeling today? 💙</h2>
        <p>Take a moment to check in with yourself.</p>
      </div>

      <div className="mood-card">

        <h3>Select your mood</h3>

        <div className="mood-options">
          {moods.map((item) => (
            <button
              key={item.name}
              type="button"
              className={
                selectedMood === item.name
                  ? "mood-option selected"
                  : "mood-option"
              }
              style={{
                "--mood-color": item.color,
              }}
              onClick={() => setSelectedMood(item.name)}
            >
              <span className="mood-emoji">
                {item.emoji}
              </span>

              <span>{item.name}</span>
            </button>
          ))}
        </div>

        <div className="mood-note">
          <label>Add a note</label>

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="How was your day?"
            rows="4"
          />
        </div>

        <button
          type="button"
          className="save-mood-button"
          onClick={saveMood}
          disabled={loading}
        >
          {loading ? "Saving..." : "Save Mood 💙"}
        </button>

        {message && (
          <p className="mood-message">
            {message}
          </p>
        )}

        {savedMoods.length > 0 && (
          <div className="previous-moods">

            <h3>Your Previous Moods</h3>

            {savedMoods.map((item) => {
              const moodDetails = getMoodDetails(item.mood);

              return (
                <div
                  className="previous-mood-item"
                  key={item.id}
                  style={{
                    "--mood-color": moodDetails.color,
                  }}
                >
                  <div>
                    <strong>
                      {moodDetails.emoji} {item.mood}
                    </strong>

                    {item.note && (
                      <p>{item.note}</p>
                    )}
                  </div>

                  <small>
                    {item.created_at
                      ? new Date(
                          item.created_at
                        ).toLocaleString("en-IN")
                      : ""}
                  </small>
                </div>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
}

export default MoodTracker;
