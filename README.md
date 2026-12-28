# AI opportunity prioritiser

Organisations collect far more AI ideas than they can fund, and the loudest or newest often wins. This tool captures each idea as a problem with a measured starting point, scores it on impact, strategic goals, feasibility and risk, and shows which to fund within a fixed capacity. Responsible AI checks act as gates, so a high score cannot buy its way past them.

**[Try the tool](https://utka0000.github.io/ai-opportunity-prioritiser/)**

**The company, its goals, the 20 sample ideas and every rating are invented.** The sample shows how the method behaves. It is not evidence of results in a real organisation.

## What the sample shows

With 30 person-months to spend:

- **6 of 20 ideas can be built now**, using 29 person-months.
- **5 ideas are held back by responsible AI gates.** Four need more checks planned, and one crosses a legal red line.
- **Ranking on claimed value and ease alone would also fund 6 ideas, but 2 of them should not be funded yet.** One makes automatic credit decisions with no fairness or explainability plan. The other infers employees' emotions, which the EU AI Act prohibits at work.
- **Nothing funded directly serves the revenue goal**, one of the two with the highest weight. The tool points this out and names the best idea ready to fill the gap.

## How it works

1. **Capture.** A form asks for the problem, today's measure, the target, the goals served and seven responsible AI questions.
2. **Gate.** The first gate an idea fails decides its outcome.
3. **Score.** Ideas that pass and those that don't are all ranked, so you can see what a blocked idea would be worth.
4. **Fund.** Ideas that pass are funded in rank order until capacity runs out. One that is too big for what is left is passed over.
5. **Stress test.** Every weight is moved by up to half, 500 times. "Holds up" shows how often the idea is still funded.

| Decision | When |
|---|---|
| Stop | It crosses a red line |
| Fix first | Too few responsible AI checks are planned for its risk tier |
| Discover | There is no measured starting point and target |
| Prepare | Feasibility is below 50 |
| Build now | It passes every gate and fits the capacity |
| Next in line | It passes every gate, but capacity has run out |

### Scoring

Each score runs from 0 to 100. The weights are defaults and can be changed in the tool.

| Score | Weight | How it is worked out |
|---|---|---|
| Impact | 35 | Four outcomes rated 0 to 5: financial, customer, employee, society and environment. The strongest counts for 60% and the average of the others for 40%. The result is multiplied by 1 if shown in a pilot, 0.8 if seen elsewhere and 0.6 if assumed. |
| Strategic goals | 25 | Contribution to each goal, 0 to 3, weighted by the importance leadership gave that goal |
| Feasibility | 25 | Data readiness 35%, technical maturity 25%, fit with process and systems 20%, skills and willingness to adopt 20% |
| Low remaining risk | 15 | 100 minus the risk left after controls |

### Responsible AI

Risk before controls uses the three dimensions the Monetary Authority of Singapore (MAS) sets as a minimum: harm if the AI is wrong (50%), reliance on it (30%) and complexity (20%). A score of 70 or more, or the top rating for harm, makes an idea high risk. From 45 it is medium.

The seven checks are the characteristics of trustworthy AI in the NIST AI Risk Management Framework. Low-risk ideas need three planned before funding, medium-risk ideas five, and high-risk ideas all seven. Full evidence on all seven halves the risk score; a plan earns half that credit.

The weights, thresholds and required numbers of checks are my design choices. None of them comes from MAS, NIST or the EU.

## Limits

- Ratings are judgements. Have two people rate each idea separately and discuss the gaps.
- Funding in rank order is easy to explain, but it does not guarantee the best possible mix for the capacity.
- Red lines are declared by the person capturing the idea. The tool does not detect them and is not legal advice.
- Ideas are saved in your browser only, and nothing is sent anywhere. Use invented ideas in the public version.

## Run it

Open `docs/index.html` in a browser. There is nothing to install. To run the tests, use Node 20 or later:

```bash
npm test
```

| Path | Contents |
|---|---|
| `docs/engine.js` | Scoring, gates, funding and stress test |
| `docs/ideas.js` | The invented company, goals and ideas |
| `docs/app.js`, `docs/index.html`, `docs/app.css` | The tool |
| `tests/` | Tests for the scoring rules and the figures quoted above |

## Sources

- [MAS Guidelines on Artificial Intelligence Risk Management for Financial Institutions](https://www.mas.gov.sg/-/media/mas-media-library/regulation/guidelines/bd/guidelines-on-artificial-intelligence-risk-management-for-financial-institutions/guidelines-on-artificial-intelligence-risk-management.pdf), October 2026
- [NIST AI Risk Management Framework: characteristics of trustworthy AI](https://airc.nist.gov/airmf-resources/airmf/3-sec-characteristics/)
- [EU AI Act, Article 5: prohibited practices](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-5)
