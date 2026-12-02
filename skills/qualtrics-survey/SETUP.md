# Setting up the qualtrics-survey skill

One-time setup, about 10 minutes. After this, every project on your computer can build Qualtrics surveys with no further setup.

## 1. Install the Python packages

The skill runs Python scripts that use two packages. On a Mac, use `python3` and `pip3` (macOS does not include a plain `python` command).

```bash
pip3 install --user git+https://github.com/lirabenjamin/qualtricsapi.git python-dotenv
```

Check that both installed:

```bash
python3 -c "import qualtrics_sdk, dotenv; print('ok')"
```

If you see a warning about `LibreSSL` or `NotOpenSSLWarning`, ignore it. It does not affect the skill.

## 2. Get your Qualtrics API token

1. Log in to Qualtrics in your browser.
2. Click your account icon (top right) → **Account Settings**.
3. Open the **Qualtrics IDs** tab.
4. Find the **API** box. If it shows a token, copy it. If it is empty, click **Generate Token**, then copy it.

**Do not click Generate Token if a token already exists unless you mean to.** A new token replaces the old one, and every script or tool using the old one stops working.

If the API box is missing, your institution has not turned on API access for your account. Ask your Qualtrics brand administrator.

## 3. Find your data center

Look at your browser's address bar while logged in to Qualtrics. The data center is the domain, for example:

- `upenn.qualtrics.com`
- `wharton.qualtrics.com`
- `iad1.qualtrics.com`

Copy only the domain: no `https://`, no path.

## 4. Save the token in one place

Save both values to a file called `.qualtrics.env` in your home folder. Replace the two placeholders, then run:

```bash
printf 'QUALTRICS_API_TOKEN=%s\nQUALTRICS_DATA_CENTER=%s\n' "PASTE_TOKEN_HERE" "yourschool.qualtrics.com" > ~/.qualtrics.env
chmod 600 ~/.qualtrics.env
```

Why this location:

- **It is shared by every project.** You set it up once, and you will not hunt for the token again in each new folder.
- **It is outside every git repository**, so you cannot commit it to GitHub by accident.
- **`chmod 600`** means only your user account can read the file.

You can also ask Claude to do this step for you. Note that anything you paste into a chat stays in that conversation's history, so running the command yourself is the safer option.

The skill looks for the token in this order:

1. A `.env` file in the current project (optional, for a project that needs a different account)
2. `~/.qualtrics.env` (the standard location)
3. A `QUALTRICS_API_TOKEN` environment variable

If you do use a project `.env`, add `.env` to that project's `.gitignore` before your next commit.

## 5. Check that it works

```bash
python3 - <<'EOF'
import os, requests
from dotenv import load_dotenv
load_dotenv(os.path.expanduser("~/.qualtrics.env"))
dc = os.getenv("QUALTRICS_DATA_CENTER")
r = requests.get(f"https://{dc}/API/v3/whoami",
                 headers={"X-API-TOKEN": os.getenv("QUALTRICS_API_TOKEN")})
print("Connected" if r.ok else f"Failed: {r.status_code} {r.text[:200]}")
EOF
```

`Connected` means you are done. Then try it in Claude Code: `/qualtrics-survey create a simple test survey`.

## If something goes wrong

| Problem | Fix |
|---|---|
| `401` or "invalid token" | The token was regenerated or mistyped. Copy it again from Account Settings → Qualtrics IDs and resave `~/.qualtrics.env`. |
| Wrong data center | The `QUALTRICS_DATA_CENTER` value must match your browser's address bar exactly. |
| `command not found: python` | Use `python3` and `pip3`. |
| `ModuleNotFoundError: qualtrics_sdk` | Rerun step 1. If you have several Pythons, install with the one you run: `python3 -m pip install --user ...`. |

## Lost the token, or moving to a new computer?

- **Find it on this computer:** `ls -l ~/.qualtrics.env`. To confirm the token is in it without printing the token: `grep -c QUALTRICS_API_TOKEN ~/.qualtrics.env` (prints `1`).
- **Get it again:** Qualtrics shows the current token anytime under Account Settings → Qualtrics IDs → API. Copy it from there. You do not need to generate a new one.
- **New computer:** redo steps 1, 4 and 5.
- **Token leaked** (committed to GitHub, pasted somewhere public): click **Generate Token** in Qualtrics to replace it, then update `~/.qualtrics.env` on every computer you use.
