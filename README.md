<div align="center">
  <img src="public/duck.png" width="92" alt="">
  <h1>JobGuard</h1>
  <p><strong>Is this job real?</strong> Check job ads and recruiter messages for signs of a scam.</p>
  <p><a href="https://shrek696.github.io/JobGuard/"><strong>Open JobGuard in your browser →</strong></a></p>
  <p>Free · No account · 20 languages · Desktop browsers</p>
</div>

![JobGuard highlighting a pay promise, a fee and a short deadline in a job offer](docs/images/analysis.png)

## Check an offer in three steps

### 1. Paste the message

Paste the whole offer into **Job Advertisement**. You can also add a company name and job URL. Choose **Analyze Job**, or press **Ctrl + Enter**. To explore without using your own text, choose **Try example**.

![An offer in the editor with the optional company and URL fields and yellow Analyze Job button](docs/images/input.png)

### 2. Open a warning

The highlighted words come directly from the offer. Select a warning to see the exact phrase and why it matters. Use the pencil to edit the offer or the trash icon to clear it.

![Expanded warning with an explanation and the original words asking for payment](docs/images/warning.png)

| Result | What to do |
| --- | --- |
| 🔴 **High risk** | Pause. Avoid sending money, credentials or identity documents. Check the offer through an independent channel. |
| 🟠 **Suspicious** | Open the warning and check the detail with the employer using contact information you find yourself. |
| ⚪ **No clear warning signs** | The rules found no clear indicators. Confirm the vacancy on the employer’s own website. |
| ⚫ **Insufficient information** | Add the full message, especially the instructions about applying and getting paid. |

### 3. If you already paid

Select **I already paid**. Contact your bank or payment provider immediately, keep the conversation and receipts, and report the incident to the platform and local authorities.

![Three steps for anyone who has already sent money](docs/images/paid.png)

For more guidance, see the US Federal Trade Commission’s [job scam examples](https://consumer.ftc.gov/articles/job-scams) and [steps to take after a payment](https://consumer.ftc.gov/articles/what-do-if-you-were-scammed).

## How it works

JobGuard checks the wording, nearby phrases, payment instructions and link structure in your browser. For example, an unusually large daily reward for rating products combined with a fee to start and pressure to reply within minutes deserves close attention. A high salary, remote work or a messaging app alone does not establish fraud.

The rules cover 16 kinds of warning signs, including requests to forward money or packages, pay for training, buy equipment, unlock tasks with cryptocurrency, or share sensitive details. The examples use the same analysis as pasted offers.

**Limitations.** JobGuard can miss scams or flag legitimate wording. It cannot verify an employer, company registration, website ownership or the identity of a recruiter. No result guarantees safety.

**Privacy.** The site has no backend, sign-up, ad trackers or external analysis service. Its code never uploads or saves your submissions, opens submitted links or fetches their contents. The **Paste** button requests clipboard access only when clicked. You can always paste directly into the text box.

## Languages

Use the globe to search by language name or code. The interface starts in English. Arabic, Persian and Urdu use a right-to-left layout.

English · Español · Français · Deutsch · العربية · हिन्दी · Português · 中文 · 日本語 · 한국어 · Русский · Türkçe · Italiano · Bahasa Indonesia · Nederlands · Polski · Tiếng Việt · فارسی · اردو · Svenska

<details>
<summary><strong>Run, test and build locally</strong></summary>

Use a recent Node.js release with npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local address Vite prints in your terminal. To run the automated checks and preview the production build, use

```sh
npm test
npm run build
npm run preview
```

The build includes the TypeScript check, also available as `npm run check`. GitHub Pages serves the root of the `gh-pages` branch. To update the live site, publish the contents of `dist/` and an empty `.nojekyll` file to that branch after testing.

The desktop integration check uses Playwright CLI. With the production preview running and Microsoft Edge installed, open a second terminal and run

```sh
npx playwright-cli -s=jobguard open http://127.0.0.1:4173/ --browser=msedge
npx playwright-cli -s=jobguard run-code --filename=tests/desktop.js
npx playwright-cli -s=jobguard close
```

</details>

## Credits and license

JobGuard is a DuckGuard Security project by [Shrek696](https://github.com/Shrek696). The [MIT license](LICENSE) covers the original code. The supplied duck artwork is excluded. Fonts and icons retain their [third-party licenses](public/THIRD-PARTY-NOTICES.txt).
