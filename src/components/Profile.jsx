import { useState, useEffect } from "react";
import { useAppStore } from "../store/useAppStore";
import Avatar from "./Avatar";

import {
  DATE_CATEGORIES
} from "../utils/dates";

import {
  CURRENCIES,
  DEFAULT_CURRENCY
} from "../utils/currency";

const DATE_CATEGORY_OPTIONS = [
  {
    value: DATE_CATEGORIES.PUBLIC_HOLIDAY,
    label: "Public Holidays"
  },
  {
    value: DATE_CATEGORIES.CHRISTIAN,
    label: "Christian Events"
  },
  {
    value: DATE_CATEGORIES.ISLAMIC,
    label: "Islamic Events"
  },
  {
    value: DATE_CATEGORIES.JEWISH,
    label: "Jewish Events"
  },
  {
    value: DATE_CATEGORIES.HINDU,
    label: "Hindu Events"
  },
  {
    value: DATE_CATEGORIES.BUDDHIST,
    label: "Buddhist Events"
  },
  {
    value: DATE_CATEGORIES.SIKH,
    label: "Sikh Events"
  },
  {
    value: DATE_CATEGORIES.SCHOOL_HOLIDAY,
    label: "School Holidays"
  },
  {
    value: DATE_CATEGORIES.FAMILY,
    label: "Family Events"
  }
];

export default function Profile() {
  const user = useAppStore(
    (s) => s.user
  );

  const sendPasswordResetEmail =
    useAppStore(
      (s) =>
        s.sendPasswordResetEmail
    );

  const updateUserEmail =
    useAppStore(
      (s) => s.updateUserEmail
    );

  const userProfile =
    useAppStore(
      (s) => s.userProfile
    );

  const setUserProfile =
    useAppStore(
      (s) => s.setUserProfile
    );

  const [firstName, setFirstName] =
    useState("");

  const [lastName, setLastName] =
    useState("");

  const [relationship, setRelationship] =
    useState("");

  const [currency, setCurrency] =
    useState(DEFAULT_CURRENCY);

  const [
    selectedDateCategories,
    setSelectedDateCategories
  ] = useState([]);

  const [newEmail, setNewEmail] =
    useState("");

  useEffect(() => {
    if (!userProfile) return;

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

    setSelectedDateCategories(
      userProfile.selectedDateCategories || [
        DATE_CATEGORIES.PUBLIC_HOLIDAY,
        DATE_CATEGORIES.FAMILY
      ]
    );

    setNewEmail(
      user?.email || ""
    );
  }, [userProfile, user]);

  if (!userProfile) {
    return (
      <div className="p-4">
        Loading profile...
      </div>
    );
  }

  console.log("Current user profile:", userProfile);

  const handleSaveProfile =
    async () => {
      await setUserProfile({
        firstName,
        lastName,
        relationship,
        currency,
        selectedDateCategories
      });
    };

  const handleUpdateEmail =
    async () => {
      if (
        !newEmail ||
        newEmail === user?.email
      ) {
        return;
      }

      await updateUserEmail(
        newEmail
      );
    };

  const handleResetPassword =
    async () => {
      if (!user?.email) return;

      await sendPasswordResetEmail(
        user.email
      );
    };

  const toggleCategory = (
    category
  ) => {
    setSelectedDateCategories(
      (current) =>
        current.includes(category)
          ? current.filter(
              (value) =>
                value !== category
            )
          : [
              ...current,
              category
            ]
    );
  };

  return (
    <div
      className="container mt-4"
      style={{
        maxWidth: "800px"
      }}
    >
      <h3 className="mb-4 text-center">
        Your Profile
      </h3>

      <div className="card p-5 shadow-sm mb-5">
        <div className="text-center mb-4">
          <Avatar size={200} />
        </div>

        <div className="mb-4">
          <label className="form-label fw-semibold">
            First Name
          </label>

          <input
            className="form-control"
            value={firstName}
            onChange={(e) =>
              setFirstName(
                e.target.value
              )
            }
          />
        </div>

        <div className="mb-4">
          <label className="form-label fw-semibold">
            Last Name
          </label>

          <input
            className="form-control"
            value={lastName}
            onChange={(e) =>
              setLastName(
                e.target.value
              )
            }
          />
        </div>

        <div className="mb-4">
          <label className="form-label fw-semibold">
            Relationship
          </label>

          <input
            className="form-control"
            value={relationship}
            onChange={(e) =>
              setRelationship(
                e.target.value
              )
            }
          />
        </div>

        <div className="mb-4">
          <label className="form-label fw-semibold">
            Currency
          </label>

          <select
            className="form-select"
            value={currency}
            onChange={(e) =>
              setCurrency(
                e.target.value
              )
            }
          >
            {CURRENCIES.map((c) => (
              <option
                key={c.code}
                value={c.code}
              >
                {c.code} ({c.symbol})
              </option>
            ))}
          </select>

          <div className="form-text">
            Used as the default
            for new bank
            accounts.
          </div>
        </div>

        <div className="mb-4">
          <label className="form-label fw-semibold">
            Calendar Categories
          </label>

          <div
            className="mt-2"
            style={{
              display: "flex",
              flexDirection:
                "column",
              gap: "10px"
            }}
          >
            {DATE_CATEGORY_OPTIONS.map(
              (category) => (
                <label
                  key={
                    category.value
                  }
                  className="form-check"
                >
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={selectedDateCategories.includes(
                      category.value
                    )}
                    onChange={() =>
                      toggleCategory(
                        category.value
                      )
                    }
                  />

                  <span
                    className="form-check-label ms-2"
                  >
                    {
                      category.label
                    }
                  </span>
                </label>
              )
            )}
          </div>

          <div className="form-text">
            Choose which
            categories of dates
            appear in your family
            calendar and
            countdowns.
          </div>
        </div>

        <button
          className="btn btn-primary w-100"
          onClick={
            handleSaveProfile
          }
        >
          Save Profile
        </button>
      </div>

      <div className="card p-5 shadow-sm mb-5">
        <h5 className="mb-4">
          Email Settings
        </h5>

        <div className="mb-4">
          <label className="form-label fw-semibold">
            Email
          </label>

          <input
            className="form-control"
            value={newEmail}
            onChange={(e) =>
              setNewEmail(
                e.target.value
              )
            }
          />
        </div>

        <button
          className="btn btn-secondary w-100 mb-3"
          onClick={
            handleUpdateEmail
          }
        >
          Update Email
        </button>

        <button
          className="btn btn-warning w-100"
          onClick={
            handleResetPassword
          }
        >
          Reset Password
        </button>
      </div>
    </div>
  );
}