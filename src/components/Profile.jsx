import { useState, useEffect } from "react";

import { useAppStore } from "../store/useAppStore";

import ProfileImagePicker from "./ProfileImagePicker";
import { uploadProfileImage, removeProfileImage } from "../utils/profileImageApi";

import {
  DATE_CATEGORIES,
} from "../utils/dates";

import {
  CURRENCIES,
  DEFAULT_CURRENCY,
} from "../utils/currency";

// ============================================================
// COUNTRY OPTIONS
// ============================================================

export const COUNTRY_OPTIONS = [
  {
    code: "GB",
    name: "United Kingdom",
  },
  {
    code: "IE",
    name: "Ireland",
  },
  {
    code: "US",
    name: "United States",
  },
  {
    code: "CA",
    name: "Canada",
  },
  {
    code: "AU",
    name: "Australia",
  },
  {
    code: "NZ",
    name: "New Zealand",
  },
  {
    code: "DE",
    name: "Germany",
  },
  {
    code: "FR",
    name: "France",
  },
  {
    code: "ES",
    name: "Spain",
  },
  {
    code: "IT",
    name: "Italy",
  },
  {
    code: "NL",
    name: "Netherlands",
  },
  {
    code: "BE",
    name: "Belgium",
  },
  {
    code: "PT",
    name: "Portugal",
  },
  {
    code: "PL",
    name: "Poland",
  },
  {
    code: "SE",
    name: "Sweden",
  },
  {
    code: "NO",
    name: "Norway",
  },
  {
    code: "DK",
    name: "Denmark",
  },
  {
    code: "FI",
    name: "Finland",
  },
  {
    code: "CH",
    name: "Switzerland",
  },
  {
    code: "AT",
    name: "Austria",
  },
  {
    code: "JP",
    name: "Japan",
  },
  {
    code: "CN",
    name: "China",
  },
  {
    code: "IN",
    name: "India",
  },
  {
    code: "ZA",
    name: "South Africa",
  },
  {
    code: "AE",
    name: "United Arab Emirates",
  },
  {
    code: "OTHER",
    name: "Other country",
  },
];

// ============================================================
// DATE CATEGORY OPTIONS
// ============================================================

const DATE_CATEGORY_OPTIONS = [
  {
    value: DATE_CATEGORIES.PUBLIC_HOLIDAY,
    label: "Public Holidays",
  },
  {
    value: DATE_CATEGORIES.CHRISTIAN,
    label: "Christian Events",
  },
  {
    value: DATE_CATEGORIES.ISLAMIC,
    label: "Islamic Events",
  },
  {
    value: DATE_CATEGORIES.JEWISH,
    label: "Jewish Events",
  },
  {
    value: DATE_CATEGORIES.HINDU,
    label: "Hindu Events",
  },
  {
    value: DATE_CATEGORIES.BUDDHIST,
    label: "Buddhist Events",
  },
  {
    value: DATE_CATEGORIES.SIKH,
    label: "Sikh Events",
  },
  {
    value: DATE_CATEGORIES.SCHOOL_HOLIDAY,
    label: "School Holidays",
  },
  {
    value: DATE_CATEGORIES.FAMILY,
    label: "Family Events",
  },
];

// ============================================================
// PROFILE
// ============================================================

export default function Profile() {
  // ==========================================================
  // STORE
  // ==========================================================

  const user = useAppStore(
    (state) => state.user
  );

  const userProfile = useAppStore(
    (state) => state.userProfile
  );

  const setUserProfile = useAppStore(
    (state) => state.setUserProfile
  );

  const updateProfileAvatar = async (file) => {
    const avatarUrl = await uploadProfileImage("user", userProfile.uid, file);
    await setUserProfile({ avatarUrl });
  };

  const removeProfileAvatar = async () => {
    await removeProfileImage("user", userProfile.uid);
    await setUserProfile({ avatarUrl: "" });
  };

  const sendPasswordResetEmail = useAppStore(
    (state) => state.sendPasswordResetEmail
  );

  const updateUserEmail = useAppStore(
    (state) => state.updateUserEmail
  );

  // ==========================================================
  // PROFILE STATE
  // ==========================================================

  const [firstName, setFirstName] = useState("");

  const [lastName, setLastName] = useState("");

  const [relationship, setRelationship] = useState("");

  const [currency, setCurrency] = useState(
    DEFAULT_CURRENCY
  );

  const [country, setCountry] = useState("GB");

  const [
    selectedDateCategories,
    setSelectedDateCategories,
  ] = useState([]);

  const [newEmail, setNewEmail] = useState("");

  // ==========================================================
  // UI STATE
  // ==========================================================

  const [savingProfile, setSavingProfile] =
    useState(false);

  const [updatingEmail, setUpdatingEmail] =
    useState(false);

  const [resettingPassword, setResettingPassword] =
    useState(false);

  const [profileMessage, setProfileMessage] =
    useState("");

  const [emailMessage, setEmailMessage] =
    useState("");

  const [passwordMessage, setPasswordMessage] =
    useState("");

  // ==========================================================
  // LOAD PROFILE
  // ==========================================================

  useEffect(() => {
    if (!userProfile) {
      return;
    }

    setFirstName(
      userProfile.firstName || ""
    );

    setLastName(
      userProfile.lastName || ""
    );

    setRelationship(
      userProfile.relationship || ""
    );

    setCurrency(
      userProfile.currency ||
      DEFAULT_CURRENCY
    );

    // Existing users without a country default to UK.
    setCountry(
      userProfile.country || "GB"
    );

    setSelectedDateCategories(
      Array.isArray(userProfile.selectedDateCategories)
        ? userProfile.selectedDateCategories
        : [
            DATE_CATEGORIES.PUBLIC_HOLIDAY,
            DATE_CATEGORIES.FAMILY,
          ]
    );

    setNewEmail(
      user?.email || ""
    );
  }, [userProfile, user?.email]);

  // ==========================================================
  // SAVE PROFILE
  // ==========================================================

  const handleSaveProfile = async () => {
    if (savingProfile) {
      return;
    }

    setSavingProfile(true);
    setProfileMessage("");

    try {
      await setUserProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        relationship: relationship.trim(),
        currency,
        country,
        selectedDateCategories,
      });

      setProfileMessage(
        "Your profile has been saved successfully."
      );
    } catch (error) {
      console.error(
        "Profile save failed:",
        error
      );

      setProfileMessage(
        "Could not save your profile. Please try again."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // ==========================================================
  // UPDATE EMAIL
  // ==========================================================

  const handleUpdateEmail = async () => {
    const email = newEmail.trim();

    if (
      !email ||
      email === user?.email ||
      updatingEmail
    ) {
      return;
    }

    setUpdatingEmail(true);
    setEmailMessage("");

    try {
      await updateUserEmail(email);

      setEmailMessage(
        "Your email update request was processed."
      );
    } catch (error) {
      console.error(
        "Email update failed:",
        error
      );

      setEmailMessage(
        "Could not update your email. Please try again."
      );
    } finally {
      setUpdatingEmail(false);
    }
  };

  // ==========================================================
  // RESET PASSWORD
  // ==========================================================

  const handleResetPassword = async () => {
    if (!user?.email || resettingPassword) {
      return;
    }

    setResettingPassword(true);
    setPasswordMessage("");

    try {
      await sendPasswordResetEmail(
        user.email
      );

      setPasswordMessage(
        "If this account is eligible, password reset instructions will be sent."
      );
    } catch (error) {
      console.error(
        "Password reset failed:",
        error
      );

      setPasswordMessage(
        "Could not request a password reset. Please try again."
      );
    } finally {
      setResettingPassword(false);
    }
  };

  // ==========================================================
  // TOGGLE DATE CATEGORY
  // ==========================================================

  const toggleCategory = (category) => {
    setSelectedDateCategories((current) =>
      current.includes(category)
        ? current.filter(
            (value) => value !== category
          )
        : [...current, category]
    );
  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (!userProfile) {
    return (
      <div className="p-4">
        Loading profile...
      </div>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div
      className="container mt-4"
      style={{
        maxWidth: "1200px",
      }}
    >
      <h3 className="mb-4 text-center">
        Your Profile
      </h3>

      {/* ======================================================
          PERSONAL PROFILE
      ====================================================== */}

      <div className="card p-4 p-md-5 shadow-sm mb-5">

        {/* AVATAR */}

        <div className="text-center mb-4">
          <ProfileImagePicker
            imageUrl={userProfile.avatarUrl || ""}
            initials={`${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase()}
            label="Your"
            size={200}
            onUpload={updateProfileAvatar}
            onRemove={removeProfileAvatar}
          />
        </div>

        {/* FIRST NAME */}

        <div className="mb-4">
          <label
            className="form-label fw-semibold"
            htmlFor="profile-firstname"
          >
            First Name
          </label>

          <input
            id="profile-firstname"
            className="form-control"
            value={firstName}
            onChange={(event) =>
              setFirstName(event.target.value)
            }
          />
        </div>

        {/* LAST NAME */}

        <div className="mb-4">
          <label
            className="form-label fw-semibold"
            htmlFor="profile-lastname"
          >
            Last Name
          </label>

          <input
            id="profile-lastname"
            className="form-control"
            value={lastName}
            onChange={(event) =>
              setLastName(event.target.value)
            }
          />
        </div>

        {/* RELATIONSHIP */}

        <div className="mb-4">
          <label
            className="form-label fw-semibold"
            htmlFor="profile-relationship"
          >
            Relationship
          </label>

          <input
            id="profile-relationship"
            className="form-control"
            value={relationship}
            onChange={(event) =>
              setRelationship(event.target.value)
            }
          />
        </div>

        {/* ====================================================
            COUNTRY
        ==================================================== */}

        <div className="mb-4">

          <label
            className="form-label fw-semibold"
            htmlFor="profile-country"
          >
            Country
          </label>

          <select
            id="profile-country"
            className="form-select"
            value={country}
            onChange={(event) =>
              setCountry(event.target.value)
            }
          >
            {COUNTRY_OPTIONS.map((item) => (
              <option
                key={item.code}
                value={item.code}
              >
                {item.name}
              </option>
            ))}
          </select>

          <div className="form-text">
            Used to personalise regional settings,
            including the default clothing and
            footwear sizes shown in the marketplace.
          </div>

        </div>

        {/* ====================================================
            CURRENCY
        ==================================================== */}

        <div className="mb-4">

          <label
            className="form-label fw-semibold"
            htmlFor="profile-currency"
          >
            Currency
          </label>

          <select
            id="profile-currency"
            className="form-select"
            value={currency}
            onChange={(event) =>
              setCurrency(event.target.value)
            }
          >
            {CURRENCIES.map((item) => (
              <option
                key={item.code}
                value={item.code}
              >
                {item.code} ({item.symbol})
              </option>
            ))}
          </select>

          <div className="form-text">
            Used as the default currency for
            new bank accounts.
          </div>

        </div>

        {/* ====================================================
            CALENDAR CATEGORIES
        ==================================================== */}

        <div className="mb-4">

          <label className="form-label fw-semibold">
            Calendar Categories
          </label>

          <div
            className="mt-2"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            {DATE_CATEGORY_OPTIONS.map(
              (category) => (
                <label
                  key={category.value}
                  className="form-check"
                >
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={selectedDateCategories.includes(
                      category.value
                    )}
                    onChange={() =>
                      toggleCategory(category.value)
                    }
                  />

                  <span className="form-check-label ms-2">
                    {category.label}
                  </span>
                </label>
              )
            )}
          </div>

          <div className="form-text">
            Choose which categories of dates
            appear in your family calendar
            and countdowns.
          </div>

        </div>

        {/* PROFILE FEEDBACK */}

        {profileMessage && (
          <div
            className="alert alert-info"
            role="status"
          >
            {profileMessage}
          </div>
        )}

        {/* SAVE PROFILE */}

        <button
          type="button"
          className="btn btn-primary w-100"
          onClick={handleSaveProfile}
          disabled={savingProfile}
        >
          {savingProfile
            ? "Saving Profile..."
            : "Save Profile"}
        </button>

      </div>

      {/* ======================================================
          EMAIL SETTINGS
      ====================================================== */}

      <div className="card p-4 p-md-5 shadow-sm mb-5">

        <h5 className="mb-4">
          Email Settings
        </h5>

        {/* EMAIL */}

        <div className="mb-4">

          <label
            className="form-label fw-semibold"
            htmlFor="profile-email"
          >
            Email
          </label>

          <input
            id="profile-email"
            type="email"
            className="form-control"
            value={newEmail}
            onChange={(event) =>
              setNewEmail(event.target.value)
            }
          />

        </div>

        {emailMessage && (
          <div
            className="alert alert-info"
            role="status"
          >
            {emailMessage}
          </div>
        )}

        <button
          type="button"
          className="btn btn-secondary w-100 mb-3"
          onClick={handleUpdateEmail}
          disabled={updatingEmail}
        >
          {updatingEmail
            ? "Updating Email..."
            : "Update Email"}
        </button>

        {/* PASSWORD RESET */}

        {passwordMessage && (
          <div
            className="alert alert-info"
            role="status"
          >
            {passwordMessage}
          </div>
        )}

        <button
          type="button"
          className="btn btn-warning w-100"
          onClick={handleResetPassword}
          disabled={resettingPassword}
        >
          {resettingPassword
            ? "Requesting Reset..."
            : "Reset Password"}
        </button>

      </div>

    </div>
  );
}