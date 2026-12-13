---
title: "What doubled at Anthropic? A guide to ECI and AECI"
date: "2026-12-13T00:00:00+08:00"
slug: "eci-to-aeci"
draft: false
layout: research
content_lang: en
description: "How Epoch and Anthropic turn scores on different tests into one capability scale, and why Anthropic’s estimate of a 2.17× acceleration depends on the shape of a curve."
summary: "Anthropic’s models went from gaining 15.0 to 32.6 AECI points a year. Move the curves, inspect the evidence and fit a small index to see what that ratio measures."
tags: ["AI evaluation", "Measurement"]
math: false
article_class: eci-article
article_css: eci.css
article_js: eci.js
---

In its [December risk update][main], Anthropic reported that its best models were gaining **32.6 AECI points a year**, up from **15.0**. How can a point in 2024 mean the same thing as a point in 2026 when the models took different tests?

{{< research-panel src="cover.html" >}}

Divide those two rates and you get **2.17×**. Change one assumption about how scores approach their ceiling and the estimate can fall to **1.1×** or rise to **4.0×**. To understand why, start with a much smaller puzzle.

{{< research-contents >}}

## When a better model scores less

Suppose an older model scores 90% on an easy test and 60% on a harder one. Its average is **75%**. A newer model scores 80% on that harder test and 30% on an even harder one. Its average is **55%**.

The new model gained 20 percentage points on the only test both took. Its average fell by exactly as much. We changed the exam halfway through the comparison.

> **The missing cells matter.** A blank can mean the test did not exist yet. Filling it with a zero would turn a historical accident into evidence of failure.

We could insist on a fixed set of tests. But once both models get almost every question right, even a large difference in skill can produce a tiny difference in scores. We need a way to introduce harder tests while keeping the old ones useful.

[Ho and colleagues][paper] borrow an idea from educational testing. In **item response theory** (IRT), a student's probability of answering a question depends on the student's ability and the question's difficulty. For AI models, treat an entire benchmark run as one item. Enough overlap between generations lets us estimate where both models and tests belong on a common scale.

## From a custom score to ECI

A benchmark still decides what counts as success. A grader might check whether a patch passes its tests, count correct answers, or award partial credit against a rubric. Each procedure produces an observed score. To use it here we need a range and a direction, with higher scores indicating better performance. The **Epoch Capabilities Index** (ECI) uses many such scores to infer one capability value for each model.

Take a four-choice quiz. Suppose random guessing sets the floor at 25% and perfect accuracy sets the ceiling at 100%. A model scoring **62.5%** is halfway through that range. It occupies the same *fraction* of its range as a model passing half the tasks on a coding benchmark with a zero floor. We still need to learn how hard each test is.

{{< research-panel src="response.html" >}}

Here, **θ** is the model's capability. Each benchmark gets a difficulty **b** and a positive slope parameter **a**. When θ equals b, the curve reaches the midpoint of the score range. A larger a makes the climb steeper. Epoch calls b the Epoch Difficulty Index, or EDI.

> **Sensitivity has units.** The raw score changes at a rate of (U − L) a p(1 − p) per capability point. Dividing by its peak gives 4p(1 − p). This relative slope tells us nothing by itself about measurement noise.

Try setting capability equal to difficulty in Figure 1. Then change the units. Every predicted score stays put. Multiplying both θ and b by a positive constant *k*, adding the same offset to each, and dividing a by *k* leaves the exponent unchanged. The two rates in a time trend also scale by *k*, so their **ratio** survives the change.

### How Epoch sets the scale

To give the numbers meaning, we need to choose an origin and a unit. Epoch initially centers benchmark difficulties at zero and fixes the geometric mean of the slopes at one. It then rescales each posterior draw so **Claude 3.5 Sonnet = 130** and **GPT-5 = 150**. The distance between these two models defines the reporting scale. A score of 150 carries no interpretation as a percentage.

The curve specifies a mean. How much should an unusual score pull the model away from its other results? [Epoch's Bayesian fit][method] gives each benchmark its own noise parameter σ. On the normalized scale it models scores with a Beta distribution whose standard deviation is **2σ√(p(1 − p))**. Noise peaks at σ halfway up the curve and shrinks toward the ends. Observed scores are clipped to [0.001, 0.999] for this likelihood.

Epoch estimates capabilities, difficulties, slopes and noise together. Its public intervals cover the middle 90% of the resulting posterior draws. A custom score supplies **one observation** to that fit. Even a perfectly measured score needs a calibrated curve before we can translate it into capability.

For example, a normalized score of 80% puts a model about 17.3 points above a test’s midpoint if a = 0.08. With a = 0.20, the same score puts it only 6.9 points above. You can check both distances by solving the curve for θ, which gives **θ − b = ln(p / (1 − p)) / a** when we treat the observed score as the mean.

## Where 2.17× comes from

Anthropic augments the public data with internal evaluations. The December version of its **Anthropic Epoch Capabilities Index** (AECI) uses a [logistic IRT fit][appendix] across **500 versions of 206 benchmarks**. The report names some public tests but gives no complete inventory or score matrix. Use the [public ECI benchmark list][suite] for Epoch's index. The two sets of scores aren't interchangeable. Even older AECI reports used different inputs and fitting choices.

There are two fits here. The first turns the score matrix into a capability estimate for each model. It even incorporates 61 results from Anthropic's own evaluations of OpenAI models to improve the overlap between labs. The second takes just the Anthropic models that advanced Anthropic's internal frontier, orders them by internal deployment date and fits a line with one change of slope.

{{< research-panel src="trend.html" >}}

The fitted break falls around **October 2025**. Before it, a ten-point gain would take about eight months at the fitted pace. After it, the same gain would take just under four. The quantity that roughly doubled was the rate at which the frontier gained points.

> **Two kinds of uncertainty.** A refit can move several models together. The report's global bars track each model's score. Its local bars measure movement relative to the preceding three releases, so shared drift can cancel out.

Anthropic resampled benchmarks with replacement and refit the model 1,000 times. The resulting **95% confidence interval for the slope ratio spans 1.74× to 2.67×**. Even within this specification, the data are compatible with a gain short of doubling. There is also uncertainty about which specification to use.

{{< research-panel src="estimates.html" >}}

### What counts as the same test?

Consider the effect of an output limit. A model that needs a long answer can hit the limit before finishing a task. In a [rerun of eight models][audit], a 128,000-token cap lowered scores by up to about three AECI points on average. Anthropic separated runs with different limits and also split out runs with thinking disabled on 19 benchmarks.

Floors and ceilings need similar care. A permissive grader can award partial credit to a blind guess. A broken task can make full marks impossible. Move either boundary and the midpoint moves too. The audit yielded more than 600 corrections and additions. During that work the estimate went from 2.02× down to 1.57× and back up to 2.17×.

### The overlap around the break

The older and newer models had especially little overlap near the apparent change in slope. Anthropic ran newer tests on older models. Claude 3 Opus and Model 7 went from **zero to 28 shared versions**.

{{< research-panel src="overlap.html" >}}

Those reruns uncovered another problem. Some early models had little training in clicking on a screen. Their scores were close to zero even when their performance elsewhere predicted much better results. One capability number struggled to explain both behaviors.

Anthropic [excluded 15 early computer-use scores][clicks] after seeing how much they mattered, retaining later results on the same tests. In the [two fits shown side by side][audit], removing those scores raised Model 7's fitted value by 6.4 points and lowered the newer Claude 3.5 Sonnet's by 3.1. Those are changes between fits. We have no independent ground truth for either model's capability.

## Why the tails matter

Changing units preserves a slope ratio. Changing the shape of the response curve can change the ratio itself. Imagine one generation improving from 20% to 50% in a year and a later generation going from 80% to 95% in the same amount of time. Which gained more capability?

Read the curves **horizontally**. A flat part of a curve demands a large move to the right for a small improvement in score. Move the upper endpoint toward 99% to see how much capability each curve assigns to that last percentage point.

{{< research-panel src="links.html" >}}

At the default settings, the later step is **1.75×** as long under log-log and just **0.55×** as long under complementary log-log. Even the answer to *which year saw more progress?* depends on the curve.

In its [full analysis][robustness], Anthropic refit the model across benchmarks and then re-estimated the time trend. The logistic curve fit best. The alternatives gave 4.0× for log-log and 1.1× for complementary log-log. An [independent assessment by METR][metr] also found substantial sensitivity to this choice on earlier data.

### How much room is left?

{{< research-panel src="difficulty.html" >}}

Model 7 can still fail tests whose midpoints it has passed. A test can keep distinguishing models above its midpoint if its curve rises slowly enough. In the [full distribution][distribution], the width at each capability level encodes the average slope in that domain. Across the suite, sensitivity peaks near **150 AECI** and falls to **about a quarter of that peak** near Model 7.

Harder tests would help. For a trend over time, the most useful next measurement might also be an *older* model on a harder test. Otherwise we risk building a better scale for the next generation and losing the connection to the last one.

## Fit a small index

Try that trade-off with five fictional models released at equal intervals. Each column is a benchmark. The starting table has 22 observed scores and eight blanks. Switch to **Early lows** to add just two observations, 1% and 2%, to column D. Watch what happens to M5, whose row you haven't touched.

{{< research-panel src="fit.html" >}}

Now choose **Weak overlap**. Column C still connects M3 and M4, but a single shared test with an unknown slope leaves the relative spacing of the groups ambiguous. Clear M3's score in C and the groups separate entirely. Even a perfect fit within each group would tell us nothing about the distance between them.

> **Counting parameters.** Five abilities plus six difficulties and six slopes, less two scale choices, leaves 15 free parameters. Fourteen observations cannot identify them all. Even with more observations, the pattern of overlap matters.

### Reproduce the example

The browser minimizes mean squared error on observed cells with small penalties on raw abilities, difficulties and log slopes. It uses 900 Adam steps and sets M2 to 130 and M4 to 150 after fitting. It accepts both 0% and 100% as observations. The error shown is the root mean squared error on the training cells in percentage points. Blank cells never enter the loss.

For the starting table, I get **178.6** for M5 and a gain ratio of **1.93×**. Adding the two low scores moves M5 to **174.8** and the ratio to **1.61×**. A small training error can coexist with a large change in the conclusion.

{{< research-resource-link src="mini_irt.py" label="Download the matching Python example" >}} and run `python3 mini_irt.py` with NumPy installed. The script includes the matrices, gradient updates, checks and scale conversion. For a full fit on the **public** data, [Epoch's implementation][code] includes a Bayesian estimator and a least-squares estimator with bootstrap resampling. The two use the same anchors. Comparing them holds the benchmark data fixed while changing how the fit handles noise.

{{< research-panel src="python.html" >}}

## What I would take away

I would read the December figure as evidence that Anthropic's frontier advanced faster on the tasks this suite measures. I would be more cautious about the precise factor. The slope depends on which generations share tests and how we convert near-perfect scores into distances.

The hardest question is causal. **How fast would the same lab have progressed without AI assistance?** An earlier year with different staff, compute and ideas gives us a historical comparison. It cannot supply that counterfactual on its own. The benchmarks also say relatively little about open-ended research judgment or projects that take months to evaluate.

To decide whether it had crossed its [threshold for automated R&D][policy], Anthropic had to make that extra judgment. The lab judged that progress had doubled or was likely to double relative to both the expected pace and the fastest sustained pace without substantial AI help. The lab saw a plausible case that automation explained a substantial share of the increase and expected further acceleration. It reached that judgment before Model 7 finished training, while saying its models still could not replace the entire research staff.

That distinction is why I'd ask for two things alongside the next headline ratio. Show which evaluations connect the generations, and show what happens when the hardest few tests change. Those are the places where we can learn whether a point still means what it used to.

## Sources

- Anson Ho et al., [*A Rosetta Stone for AI Benchmarks*][paper]. The original motivation for linking generations of tests.
- Epoch AI, [ECI methodology][method], [included benchmarks][suite] and [reference implementation][code]. These are living resources.
- Anthropic, [*AI R&D Risk Update*, December 10, 2026][main]. See [§2][policy] for attribution and [Appendix 6.2][appendix] for the measurement choices.
- METR, [independent assessment of AI R&D acceleration at Anthropic][metr], November 2026. It analyzes an earlier data set.

[paper]: https://arxiv.org/abs/2512.00193
[method]: https://epoch.ai/data/eci-documentation/methodology
[suite]: https://epoch.ai/data/eci-documentation/data
[code]: https://github.com/epoch-research/eci-public
[metr]: https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/
[main]: https://assets.claude.com/5138206ba4bff1f425c849a6198b806a4d962ad5.pdf#page=8
[policy]: https://assets.claude.com/5138206ba4bff1f425c849a6198b806a4d962ad5.pdf#page=5
[appendix]: https://assets.claude.com/5138206ba4bff1f425c849a6198b806a4d962ad5.pdf#page=35
[robustness]: https://assets.claude.com/5138206ba4bff1f425c849a6198b806a4d962ad5.pdf#page=39
[clicks]: https://assets.claude.com/5138206ba4bff1f425c849a6198b806a4d962ad5.pdf#page=40
[audit]: https://assets.claude.com/5138206ba4bff1f425c849a6198b806a4d962ad5.pdf#page=41
[distribution]: https://assets.claude.com/5138206ba4bff1f425c849a6198b806a4d962ad5.pdf#page=43
