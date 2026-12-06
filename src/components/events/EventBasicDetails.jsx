import EmojiPicker from "../reusable/EmojiPicker";

import {
  DATE_EMOJIS,
  resolveDateEmoji,
  searchDateEmojis,
} from "../../utils/dateEmojis";

export default function EventBasicDetails({
  form,
  updateField,
}) {
  return (
    <>
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(320px,1fr))",
          gap: 20,
          marginTop: 20,
        }}
      >
        <div>
          <label>
            Name
          </label>

          <input
            className="form-control"
            value={
              form.name
            }
            onChange={(e) =>
              updateField(
                "name",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label>
            Emoji
          </label>

          <EmojiPicker
            value={
              form.image
            }
            suggestions={
              DATE_EMOJIS
            }
            resolve={
              resolveDateEmoji
            }
            searchFn={
              searchDateEmojis
            }
            onChange={(
              emoji
            ) =>
              updateField(
                "image",
                emoji
              )
            }
          />
        </div>
      </div>

      <div
        style={{
          marginTop: 20,
        }}
      >
        <label>
          Description
        </label>

        <textarea
          rows={4}
          className="form-control"
          value={
            form.description
          }
          onChange={(e) =>
            updateField(
              "description",
              e.target.value
            )
          }
        />
      </div>
    </>
  );
}