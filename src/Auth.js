import React, { useState, useEffect } from "react";
import logo from "./assets/logo.png";
import { auth, provider, db } from "./firebase";
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";

const SESSION_TIME = 15 * 60 * 1000; // 15 minutes

// Who can use the app is no longer listed here. It comes from the
// "enrollments" list in Firestore, which Graphy fills automatically.
// To add or remove someone by hand, use scripts\student-access.ps1
// (in the GannWheel project) with -App astrocalendar.

// 🔓 Emails that are never logged out after 15 minutes (staff)
const unlimitedAccessEmails = [
  "rupamdholakiya@gmail.com",
  "rupamdholakiya023@gmail.com",
  "harshubh@gmail.com",
  "rupamdholakiya2198@gmail.com",
  "sheikhzeeshan07@gmail.com",
  "mishra.honey458@gmail.com",
  "neha@harshubh.com",
  "shah@harshubh.com",
  "class@harshubh.com",
  "info@harshubh.com"
];

const MESSAGES = {
  none: "We couldn't find an enrollment for this email. Please sign in with the same email you used to enroll in the course.",
  expired: "Your access has expired. Please renew your enrollment to continue.",
  revoked: "Access for this email has been cancelled. Please contact support if you think this is a mistake."
};

// Works out whether an enrollment record gives access right now.
function accessFor(enrollment) {
  if (!enrollment) return "none";
  if (enrollment.status !== "active") return "revoked";
  if (enrollment.expiresAt && enrollment.expiresAt.toMillis() < Date.now()) {
    return "expired";
  }
  return "active";
}

const Auth = ({ children }) => {
  const [user, setUser] = useState(null);
  const [access, setAccess] = useState("loading");
  const [loading, setLoading] = useState(true);

  // ✅ AUTH + ENROLLMENT CHECK
  useEffect(() => {
    let stopEnrollmentListener = null;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (stopEnrollmentListener) {
        stopEnrollmentListener();
        stopEnrollmentListener = null;
      }

      setUser(currentUser);

      const email = currentUser && currentUser.email
        ? currentUser.email.toLowerCase()
        : null;

      if (!currentUser || !email) {
        setAccess("none");
        localStorage.removeItem("loginTime");
        setLoading(false);
        return;
      }

      setAccess("loading");

      // Live listener: if the enrollment arrives a few seconds after login,
      // or access is revoked, the app updates by itself.
      stopEnrollmentListener = onSnapshot(
        doc(db, "enrollments", email),
        (snap) => {
          const result = accessFor(snap.exists() ? snap.data() : null);
          setAccess(result);

          if (result === "active" && !localStorage.getItem("loginTime")) {
            localStorage.setItem("loginTime", Date.now());
          }
          setLoading(false);
        },
        (error) => {
          console.error("Could not check enrollment:", error);
          setAccess("none");
          setLoading(false);
        }
      );
    });

    return () => {
      if (stopEnrollmentListener) stopEnrollmentListener();
      unsubscribe();
    };
  }, []);

  // ⏱ SESSION TIMER
  useEffect(() => {
    const interval = setInterval(() => {
      if (
        user &&
        user.email &&
        unlimitedAccessEmails.includes(user.email.toLowerCase())
      ) {
        return;
      }

      const loginTime = localStorage.getItem("loginTime");

      if (loginTime) {
        const currentTime = Date.now();

        if (currentTime - loginTime > SESSION_TIME) {
          alert("Session expired ⏰ Please login again");
          signOut(auth);
          localStorage.removeItem("loginTime");
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [user]);

  // 🔐 LOGIN
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error(err);
      if (err.code !== "auth/popup-closed-by-user") {
        alert("Login failed ❌");
      }
    }
  };

  // 🔓 LOGOUT
  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem("loginTime");
  };

  // ⏳ LOADING
  if (loading || (user && access === "loading")) {
    return <h2 style={{ color: "white", textAlign: "center" }}>Loading...</h2>;
  }

  // 🔐 LOGIN SCREEN
  if (!user) {
    return (
      <div style={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column"
      }}>
        <div className="header">
          <img src={logo} alt="logo" className="logos" />
        </div>

        <h2>🔐 Private Astro Calendar</h2>

        <button
          onClick={handleLogin}
          style={{
            marginTop: "20px",
            padding: "10px 20px",
            border: "none",
            background: "#4285F4",
            color: "white",
            borderRadius: "5px",
            cursor: "pointer"
          }}
        >
          Login with Google
        </button>
      </div>
    );
  }

  // 🚫 NO ACTIVE PLAN
  if (access !== "active") {
    return (
      <div style={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        padding: "20px",
        textAlign: "center"
      }}>
        <div className="header">
          <img src={logo} alt="logo" className="logos" />
        </div>

        <h2>Access not available</h2>

        <p style={{ maxWidth: "420px" }}>{MESSAGES[access] || MESSAGES.none}</p>

        <p style={{ fontSize: "14px", opacity: 0.8 }}>Signed in as {user.email}</p>

        <button
          onClick={handleLogout}
          style={{
            marginTop: "20px",
            padding: "10px 20px",
            border: "none",
            background: "#4285F4",
            color: "white",
            borderRadius: "5px",
            cursor: "pointer"
          }}
        >
          Sign in with a different email
        </button>
      </div>
    );
  }

  // 🔓 AFTER LOGIN
  return (
    <>
      <div className="top-bar">
        <button
          onClick={handleLogout}
          style={{
            padding: "6px 12px",
            background: "#ff5252",
            color: "white",
            border: "none",
            borderRadius: "5px",
            cursor: "pointer"
          }}
        >
          Logout
        </button>
      </div>

      {children}
    </>
  );
};

export default Auth;
