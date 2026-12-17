---
layout: page
title: Drivetrain transition policy scenarios
description: Interactive policy scenarios for projected Swedish new-car sales shares by drivetrain.
hide_description: true
img: /assets/images/project-sketches/drivetrain-transitions-ev.png
importance: 4
permalink: /projects/drivetrain-demand-model/
---

This tool provides a visual exploration of policy scenarios for Swedish new-car sales by drivetrain. It is designed to show how selected 
policy assumptions affect the electrification rate of the passenger vehicle fleet. Methods, data and key assumptions are presented below.

**Background:** In recent years, BEV sales in Sweden have lagged behind those of several Nordic neighbors. The reasons are multiple, 
but the slowdown has followed from cuts to fuel excise taxes, lower blending mandates and the removal of purchase incentives for BEV and PHEV vehicles. 
This prompted me to finalize a policy-driven demand model, originating from previous work on a government assignment, 
and use it to explore a series of policy scenarios.

<link rel="stylesheet" href="{{ '/assets/css/drivetrain-demand-model.css?v=20260521-elasticity-active-text' | relative_url }}">

<div
  id="drivetrain-demand-model"
  class="drivetrain-app"
  data-drivetrain-app
  aria-live="polite"
>
  <div class="drivetrain-status" data-status>Loading model run...</div>

  <div class="drivetrain-shell" hidden>
    <section class="drivetrain-toolbar" aria-label="Scenario controls">
    </section>

    <section class="drivetrain-elasticity-control" data-elasticity-control aria-label="Elasticity assumptions"></section>

    <section class="drivetrain-chart-wrap" aria-label="Sales share chart">
      <div class="drivetrain-chart-head">
        <div>
          <p class="drivetrain-kicker">New-car sales shares</p>
          <h3>2024-2035</h3>
        </div>
      </div>
      <div class="drivetrain-chart" data-chart></div>
    </section>

    <section class="drivetrain-details" aria-label="Scenario details">
      <div class="drivetrain-panel">
        <div class="drivetrain-panel-head">
          <div>
            <p class="drivetrain-kicker">Difference from adopted</p>
            <h3 data-delta-title></h3>
          </div>
          <div class="drivetrain-year-toggle" data-year-toggle aria-label="Summary year"></div>
        </div>
        <div class="drivetrain-delta-grid" data-delta-grid></div>
      </div>
    </section>
    
    <section class="drivetrain-fuel-prices" data-fuel-prices aria-label="Consumer fuel prices for selected scenario">
      <div class="drivetrain-mini-chart-head">
        <div>
          <p class="drivetrain-kicker">Consumer fuel prices</p>
          <p class="drivetrain-mini-description">Lines are indexed to 2024 = 100 for comparability. Labels show real 2024 prices for the chosen scenario.</p>
        </div>
      </div>
      <div class="drivetrain-fuel-price-chart" data-fuel-price-chart></div>
    </section>

    <section class="drivetrain-technology-curves" data-technology-curves aria-label="Exogenous technology S-curves for BEV vehicles">
      <div class="drivetrain-technology-curves-head">
        <div>
          <p class="drivetrain-kicker">Technology S-curves</p>
          <p class="drivetrain-mini-description">BEV technology, charging infrastructure and other non-price adoption factors. The selected technology path is highlighted.</p>
        </div>
      </div>
      <div class="drivetrain-technology-curve-chart" data-technology-curve-chart></div>
    </section>
  </div>
</div>

<script>
window.DRIVETRAIN_DEMAND_MODEL_PATHS = {
  base: "{{ '/assets/data/drivetrain-demand-model/data/' | relative_url }}",
  index: "{{ '/assets/data/drivetrain-demand-model/data/scenario_index.json' | relative_url }}?v=20260521-elasticity-active-text",
  technology: "{{ '/assets/data/drivetrain-demand-model/data/technology_scenarios.json' | relative_url }}?v=20260521-elasticity-active-text",
  technologySummary: "{{ '/assets/data/drivetrain-demand-model/data/technology_summary.csv' | relative_url }}?v=20260521-elasticity-active-text",
  policyLevers: "{{ '/assets/data/drivetrain-demand-model/data/policy_levers.json' | relative_url }}?v=20260521-elasticity-active-text"
};
</script>
<script src="{{ '/assets/js/drivetrain-demand-model.js?v=20260521-elasticity-active-text' | relative_url }}"></script>

## Method
The  model simulates annual drivetrain market shares for new passenger cars using a calibrated nested-logit structure. The choice set consists of gasoline, diesel, hybrid electric (HEV), plug-in hybrid (PHEV) and battery electric vehicles (BEV). 
Utility is specified at the drivetrain level and includes purchase price, fuel or electricity cost and a drivetrain-specific constants. 

The drivetrains are grouped into two nests. Gasoline, diesel, HEV and PHEV are placed in a combustion/hybrid nest, while BEV is placed in a separate pure-electric nest. 
The model is calibrated to observed drivetrain market shares in the model base year 2024 by adjusting alternative-specific constants, with gasoline used as the reference. 

A separate technology path represents non-price developments affecting BEV and PHEV adoption, including vehicle availability, battery costs, model variety, charging access, and consumer familiarity. 
This path is specified as an S-curve and normalized to zero in 2024. The S-curve is calibrated to exogenous technology anchors for the adopted-policy baseline. These anchors represent plausible BEV shares under adopted policy, 
informed by external electrification outlooks such as the IEA Stated Policies Scenario and adjusted to the Swedish passenger-car context. All adopted-policy baselines are aligned with the same technology path, so that differences 
between policy scenarios are driven by price and policy responses rather than by different assumptions about underlying technology diffusion.
## Data
The model is built on annual Swedish data for new passenger car registrations aggregated by year, model and drivetrain in order to generate vehicle purchase prices. Observed drivetrain shares
are deerived from Trafikanalys and used to calibrate shares in the 2024 model base year.

Fuel prices are decomposed into a product price, excise tax, VAT and used to construct a final consumer price. Gasoline and diesel prices are based on pump-price data. Electricity
prices are based on household electricity-price data (Statistics Sweden). All prices enter as nominal and are converted to real 2024 prices in the model.

Price responses are based on published own-price and cross-price elasticities. Purchase-price elasticities determine the response to changes in vehicle prices, including purchase subsidies. 
Fuel-price elasticities determine the response to changes in gasoline, diesel, electricity and the blended PHEV energy price. 

The default elasticity specification is based on Fridstrøm and Østli (2021) which provides conservative and un-segmented elasticities based on Norwegian micro data. Alternative specifications use purchase-price elasticities from Xing et al. (2021), combined with Swedish electricity-price elasticities from Vesterberg (2025). 
Higher BEV purchase-price elasticities are explored to reflect that the EV market is moving from early adopters toward more price-sensitive mass-market segments.
