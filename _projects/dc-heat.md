---
layout: page
title: Data center waste heat in district heating
description: How much data center waste heat a district heating network can use, and what it replaces.
hide_description: true
img: /assets/images/project-sketches/dc-heat-network.png
importance: 3
permalink: /projects/dc-heat/
---

Data centers turn almost all of their electricity into low-grade heat. Using that heat in a district heating network takes a heat pump, which adds electricity demand. The heat can also replace heat from combined heat and power (CHP) plants, which then produce less electricity. The net effect on fuel use and electricity demand depends on how the network produces its heat today, for example from coal, biomass CHP or waste incineration. Pick a network or change the assumptions below to see how much heat the network can receive, how much fuel it saves and how electricity demand changes.

<link rel="stylesheet" href="{{ '/assets/css/dc-heat.css' | relative_url }}?v={{ site.time | date: '%Y%m%d%H%M%S' }}">

<div class="dc-heat" data-dc-heat data-networks="{{ '/assets/data/dc-heat/networks.json' | relative_url }}?v={{ site.time | date: '%Y%m%d%H%M%S' }}">
  <p class="dch-status">Loading the figure...</p>
</div>

<script src="{{ '/assets/js/dc-heat.js' | relative_url }}?v={{ site.time | date: '%Y%m%d%H%M%S' }}"></script>

## Method

<div class="dch-method" data-dc-heat-method="{{ '/assets/data/dc-heat/method.json' | relative_url }}?v={{ site.time | date: '%Y%m%d%H%M%S' }}">
  <p>Loading the method...</p>
</div>

<script src="{{ '/assets/js/dc-heat-method.js' | relative_url }}?v={{ site.time | date: '%Y%m%d%H%M%S' }}"></script>

## City data

The values for each network are approximate. They come from the district heating inventory that I keep for my Nordic electricity model. Each value there has a source and is marked as reported, derived or estimated. Average demand is annual customer deliveries divided by 8,760 hours. Where peak demand is not reported, it is estimated from deliveries with an assumed number of full-load hours. The IT loads of the data centers are my choice, for illustration.

<div id="dc-heat-cities"></div>
