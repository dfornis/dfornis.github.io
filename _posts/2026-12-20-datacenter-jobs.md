---
layout: post
title: "Data centers use a lot of electricity. How many jobs do they bring?"
title_sv: "Datacenter drar mycket el. Hur många jobb ger de?"
date: 2026-12-20
description: "Direct operating jobs, construction booms, and electricity use across Nordic data centers, US studies, and Swedish heavy industry."
thumbnail: /assets/img/blog/datacenter-jobs-thumb.svg
thumbnail_alt: "Scatter chart on linear axes showing operating jobs per MW dropping sharply as Nordic data centers scale toward 1,000 MW, approaching the lower US benchmark range."
related_posts: false
---

<link rel="stylesheet" href="{{ '/assets/css/blog-datacenter-jobs.css' | relative_url }}">

<div data-lang="en" markdown="1">

Are data centers ghostly shells filled with rows of servers, quietly devouring electricity without a person in sight? Or are they a major new industry, employing hundreds of high-tech workers per site while supporting local supply chains? These are the two conflicting visions presented to local politicians and planners looking to revitalize their economies. Both cannot be true at the same time.

</div>

<!--more-->

<div data-lang="en" markdown="1">

"A couple of dozen jobs isn't too shabby," the city manager of Raseborg in southern Finland [told Svenska Yle](https://yle.fi/a/7-10077688) in May 2025 about a planned 100 MW data center in Karis. In Sweden, a local decision-maker in Sundsvall, next to Google's planned gigawatt-scale site in Timrå, put it bluntly – he would rather have a few jobs locally, despite the heavy electricity demand, than see the power exported south, leaving zero value for the municipality.

This is a clear trade-off between national costs, in terms of higher electricity prices and reduced power availability, and potential local gains. So how large are the local gains? In this post, I look at direct employment figures from my [Nordic Datacenter Tracker](/projects/datacenter-tracker/), compare them with observed sites and US studies, and place data centers alongside other electricity-intensive Swedish industries.

## Inside a smaller site: Meta in Luleå

</div>

<div data-lang="sv" markdown="1">

Är datacenter spöklika lador av stål fyllda med rader av servrar, som i tysthet slukar el utan en människa i sikte? Eller är de en ny basindustri som sysselsätter hundratals kvalificerade arbetare per anläggning och samtidigt ger uppdrag åt lokala leverantörer? Det är två motstridiga bilder som möter lokalpolitiker och planerare som vill blåsa nytt liv i den lokala ekonomin. Båda kan inte stämma samtidigt.

”Ett tiotal arbetsplatser är inte heller fy skam”, sa stadsdirektören i Raseborg i södra Finland [till Svenska Yle](https://yle.fi/a/7-10077688) i maj 2025 om ett planerat datacenter på 100 MW i Karis. I Sverige uttryckte sig en lokal beslutsfattare i Sundsvall, granne med Googles planerade anläggning i gigawattskala i Timrå, rakt på sak: hellre några jobb lokalt, trots det stora elbehovet, än att elen går söderut utan att lämna något kvar i kommunen.

Det är en tydlig avvägning mellan nationella kostnader, i form av högre elpriser och uppbokad eleffekt, och möjliga lokala vinster. Hur stora är då de lokala vinsterna? I det här inlägget går jag igenom uppgifter om direkt sysselsättning från min [Nordic Datacenter Tracker](/projects/datacenter-tracker/), jämför dem med anläggningar i drift och amerikanska studier, och sätter datacenter i relation till andra elintensiva svenska industrier.

## Ett exempel från verkligheten: Meta i Luleå

</div>

<figure class="dcpost-sketch">
  <img
    src="{{ '/assets/img/blog/datacenter-jobs-cross-section.png' | relative_url }}"
    alt="Cross-section sketch of a data center showing technicians maintaining electrical switchgear, rooftop cooling units, server racks, and a security desk."
  >
</figure>

<div data-lang="en" markdown="1">

Data centers vary in size and purpose, and capacity is usually measured in megawatts (MW) of IT load or grid connection. Many planned projects today reach hundreds of MW or even gigawatt scale, and staffing does not scale linearly with power. Smaller data centers often employ significantly more people per MW than large hyperscale sites, and especially more than facilities built for AI workloads.

Let's start with a concrete example of a smaller, non-AI site. With a cool climate and cheap, renewable electricity, Luleå in northern Sweden became the site of Meta's first European data center (announced in 2011, opened in 2013). A recurring question around such projects is how many people they employ, and how many of those workers actually live and pay income tax in the host municipality.

In a 2017 follow-up study, [Sweco](https://www.investindalarna.se/app/uploads/2017/11/facebook-datahall-sweco.pdf#page=18) found that direct operating employment at the Luleå site totaled 226 full-time equivalents (FTEs): 45 employed directly by Facebook and 181 through third-party providers covering IT support, network maintenance, electrical work, security, and cleaning. About two-thirds (150 FTEs) lived in the Luleå region, while 51 lived elsewhere in Sweden and 25 lived abroad.

</div>

<div data-lang="sv" markdown="1">

Datacenter skiljer sig åt i storlek och användning. Kapaciteten anges oftast i megawatt (MW), antingen som IT-last eller som nätanslutning. Många planerade projekt ligger i dag på hundratals MW eller till och med i gigawattskala, och bemanningen växer inte i takt med effekten. Mindre datacenter sysselsätter ofta betydligt fler personer per MW än stora hyperscale-anläggningar, och ännu fler jämfört med anläggningar byggda för AI.

Vi börjar med en mindre anläggning utan AI-inriktning. Tack vare svalt klimat och billig, förnybar el fick Luleå Metas första datacenter i Europa (tillkännagivet 2011, öppnat 2013). En återkommande fråga kring sådana projekt är hur många de sysselsätter, och hur många av de anställda som faktiskt bor och betalar inkomstskatt i kommunen.

I en uppföljning från 2017 fann [Sweco](https://www.investindalarna.se/app/uploads/2017/11/facebook-datahall-sweco.pdf#page=18) att den direkta sysselsättningen i driften av anläggningen i Luleå uppgick till 226 årsarbeten (heltidstjänster): 45 hos Facebook och 181 hos underleverantörer inom IT-support, nätverksunderhåll, elarbeten, bevakning och städning. Ungefär två tredjedelar (150 årsarbeten) bodde i Luleåregionen, medan 51 bodde i övriga Sverige och 25 utomlands.

</div>

{% include blog/datacenter-jobs/fig1-lulea.html %}

<div data-lang="en" markdown="1">

This is fairly representative of smaller, non-AI data centers. While electricity-intensive, they still employ a decent number of people once contracted staff are counted alongside the operator's own employees.

One can inflate these numbers by including indirect and induced jobs, as consultancies routinely do when projecting employment for new investments. Indirect jobs are estimated in the supply chain as the site buys goods and services, while induced jobs are created when workers spend their wages locally, at the pizzeria or grocery store. I will not speculate on indirect and induced jobs here, since they are gross effects that do not account for whether those jobs would have existed without the investment. In Luleå, for example, Sweco counted energy-sector jobs from supplying electricity to the facility as added indirect jobs, even though that electricity would have been produced anyway. Estimating indirect and induced jobs therefore takes careful modeling and assumptions, which is rare in consultancy reports. A general piece of advice: ignore indirect and induced jobs, and stick to direct jobs as the only knowable claim.

## Scaling up: Nordic promises vs. US outcomes

Meta's Luleå site is a good example of a smaller, non-AI facility. Now let's look at the larger picture and see what happens when projects scale up across the Nordics and the US. Here we switch from absolute job numbers to operating jobs per MW, since data centers are extremely electricity-intensive. The relevant question is what society gets from committing cheap, fossil-free electricity to these sites rather than to alternative uses.

The figure below plots 34 direct employment estimates across 33 projects from the [Nordic Datacenter Tracker](/projects/datacenter-tracker/) (mostly company announcements alongside a handful of operating sites) against two recent US benchmarks. The US is a more mature market for data centers and therefore provides a broader range of observed data points.

</div>

<div data-lang="sv" markdown="1">

Det här är ganska representativt för mindre datacenter utan AI-inriktning. De är elintensiva men sysselsätter ändå ett hyfsat antal personer när inhyrd personal räknas med vid sidan av operatörens egna anställda.

Man kan blåsa upp siffrorna genom att räkna in indirekta och inducerade jobb, vilket konsultbolag rutinmässigt gör när de räknar fram sysselsättningen för nya investeringar. Indirekta jobb är de som beräknas uppstå i leverantörskedjan när anläggningen köper varor och tjänster. Inducerade jobb är de som uppstår när de anställda handlar lokalt, på pizzerian eller i matbutiken. Jag tänker inte spekulera i indirekta och inducerade jobb här, eftersom de är bruttoeffekter som inte tar hänsyn till om jobben hade funnits även utan investeringen. I Luleå räknade Sweco till exempel elleveranserna till anläggningen som nya indirekta jobb i energisektorn, trots att elen hade producerats ändå. Att uppskatta indirekta och inducerade jobb kräver därför noggrann modellering och genomtänkta antaganden, något som sällan finns i konsultrapporter. Mitt råd: bortse från indirekta och inducerade jobb och håll dig till de direkta. Det är de enda som faktiskt går att belägga.

## Upp i skala: nordiska siffror mot amerikanska utfall

Luleå visar hur det ser ut på en mindre anläggning. Nu vidgar vi perspektivet och ser vad som händer när projekten skalas upp i Norden och USA. Här går vi över från antal jobb till driftjobb per MW, eftersom datacenter är extremt elintensiva. Frågan är vad samhället får ut av att låta billig, fossilfri el gå till de här anläggningarna i stället för till annat.

Figuren nedan visar 34 uppskattningar av direkt sysselsättning för 33 projekt i [Nordic Datacenter Tracker](/projects/datacenter-tracker/) (mest företagens egna besked och en handfull anläggningar i drift) tillsammans med två färska amerikanska jämförelsevärden. USA är en mognare marknad för datacenter, och där finns därför fler faktiska utfall att jämföra med.

</div>

{% include blog/datacenter-jobs/fig2-nordic.html %}

<div data-lang="en" markdown="1">

One thing becomes clear from the graph: as sites grow in capacity, they employ fewer people per MW. This is partly because every data center needs a baseline staff (security, maintenance, management) regardless of size, and partly because larger sites are more automated and run more standardized workloads that require less hands-on work per megawatt. The observed Nordic sites (smaller, conventional facilities like Rjukan, Falun, and Hamar) sit to the left, while planned campuses reach 600–1,000 MW at roughly 0.3 to 0.7 jobs per MW.

Recent US estimates are lower. [Ryu and Hiatt (2025)](https://hamminstitute.org/site-files/documents/data_center_workforce.pdf#page=11) estimate 0.15–0.35 direct operating FTEs per MW across facility sizes, and 0.18–0.30 FTEs per MW for hyperscale sites of 100 MW or more. A [University of Montana (BBER)](https://bber.umt.edu/pubs/econ/Data%20Center%20Economic%20Impact.pdf#page=16) study fitting a log-log model across 14 US facilities finds an elasticity of 0.58: quadrupling capacity from 500 MW to 2,000 MW roughly doubles permanent staff, from 168 to 373 (or from 0.34 down to 0.19 jobs per MW).

It's hard to know exactly why most Nordic sites report higher announced figures than those US ranges, but I suspect three main reasons. First, announced numbers are non-binding estimates published while developers seek land, zoning, and local political support, where jobs are the main selling point. Second, staffing definitions vary across sources: some announcements include all regular on-site contractors for security, cleaning, and maintenance, while others count only core staff. Third, AI servers draw far more power per rack than older cloud equipment, pushing jobs per MW down further. In planning documents for the Torsboda industrial park in Timrå, [Business Sweden noted](https://www.svt.se/nyheter/lokalt/vasternorrland/underlaget-avslojar-jatterisk-med-ai-center-95-procent-farre-jobb-i-framtiden) that AI density could cut staffing per MW by 90 percent or more.

## Rural vs. urban: where do the jobs go?

Planned sites will use large amounts of electricity while employing relatively few people per MW. In absolute terms, however, a large campus can still employ a fair number of people: a 600 MW site can mean 200 to 300 operating jobs. What is easy to miss is how those direct jobs affect the economies of rural and urban areas differently.

In a recent study of US data centers, [Yue and Zeng (2026)](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6497238) found that openings in non-urban counties had no detectable effect on private-sector employment, whereas sites in metropolitan counties increased private jobs, wages, and business establishments. Urban labor markets already have the skilled technicians and service firms needed to supply a site locally, while rural sites rely more heavily on fly-in, fly-out staff and imported goods and services.

<figure class="dcpost-sketch">
  <img
    src="{{ '/assets/img/blog/datacenter-jobs-rural-urban.png' | relative_url }}"
    alt="Two sketches of the same data center. Top: in a rural setting, where a plane drops a technician and supply crates by parachute while a moose looks on in surprise. Bottom: in a town, with apartment blocks, a shop, a bus, commuting technicians and a nearby service workshop."
  >
</figure>

## What about the construction boom?

Some local politicians pin their hopes on the construction phase, expecting a boom in local contracts and services. Data centers have a huge physical footprint and do require large construction crews while they are being built. Still, the local benefits are easily overstated (and a temporary influx of traveling or foreign contractors can be outright disruptive in a small town), and few of those workers pay income tax locally.

The [University of Montana study](https://bber.umt.edu/pubs/econ/Data%20Center%20Economic%20Impact.pdf#page=12) illustrates this for a 1,000 MW data center built in two phases over four years. Direct on-site construction averages around 490 workers per year, partly overlapping with early operations before dropping off once construction finishes. Of every <span>$</span>100 spent on equipment and construction, <span>$</span>91 leaves the state: <span>$</span>70 goes to IT hardware and <span>$</span>21 to power, cooling, and safety equipment manufactured elsewhere. Only <span>$</span>9 is spent locally on site work and building construction.
{: .mathjax_ignore .tex2jax_ignore}

</div>

<div data-lang="sv" markdown="1">

En sak framgår tydligt av diagrammet: ju större anläggningarna blir, desto färre personer sysselsätter de per MW. Det beror dels på att varje datacenter behöver en grundbemanning (bevakning, underhåll, ledning) oavsett storlek, dels på att större anläggningar är mer automatiserade och har en mer standardiserad drift som kräver mindre handpåläggning per megawatt. De nordiska anläggningar som redan är i drift (mindre, konventionella anläggningar som Rjukan, Falun och Hamar) ligger till vänster, medan planerade storanläggningar ligger på 600–1 000 MW och ungefär 0,3–0,7 jobb per MW.

Färska amerikanska uppskattningar ligger lägre. [Ryu och Hiatt (2025)](https://hamminstitute.org/site-files/documents/data_center_workforce.pdf#page=11) kommer fram till 0,15–0,35 direkta årsarbeten i drift per MW för anläggningar av olika storlek, och 0,18–0,30 årsarbeten per MW för hyperscale-anläggningar på 100 MW eller mer. En studie från [University of Montana (BBER)](https://bber.umt.edu/pubs/econ/Data%20Center%20Economic%20Impact.pdf#page=16) skattar en log-log-modell på 14 amerikanska anläggningar och finner en elasticitet på 0,58: om kapaciteten fyrdubblas från 500 MW till 2 000 MW ungefär fördubblas den permanenta personalstyrkan, från 168 till 373 personer (eller från 0,34 ner till 0,19 jobb per MW).

Det är svårt att veta exakt varför de flesta nordiska anläggningar anger högre siffror än de amerikanska intervallen, men jag misstänker tre huvudsakliga skäl. För det första är de utlovade siffrorna icke-bindande uppskattningar som går ut medan exploatören letar mark, väntar på detaljplan och söker lokalt politiskt stöd. I det läget är jobben det främsta försäljningsargumentet. För det andra räknar källorna olika. Vissa tar med alla fasta underleverantörer på plats för bevakning, städning och underhåll, medan andra bara räknar kärnpersonalen. För det tredje drar AI-servrar mycket mer effekt per serverskåp än äldre molnutrustning, vilket pressar ner antalet jobb per MW ytterligare. I planeringsunderlaget för industriområdet Torsboda i Timrå [konstaterade Business Sweden](https://www.svt.se/nyheter/lokalt/vasternorrland/underlaget-avslojar-jatterisk-med-ai-center-95-procent-farre-jobb-i-framtiden) att AI-utrustningens högre effekttäthet kan minska bemanningen per MW med 90 procent eller mer.

## Landsbygd eller stad: var hamnar jobben?

De planerade anläggningarna kommer att använda stora mängder el och samtidigt sysselsätta relativt få personer per MW. I absoluta tal kan en stor anläggning ändå ge en hel del jobb: en anläggning på 600 MW kan innebära 200 till 300 driftjobb. Det som är lätt att missa är hur olika de direkta jobben påverkar ekonomin på landsbygden och i städer.

I en färsk studie av amerikanska datacenter fann [Yue och Zeng (2026)](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6497238) att etableringar i countyn utanför storstadsområden inte hade någon mätbar effekt på sysselsättningen i privat sektor. Anläggningar i storstadsområden ökade däremot antalet privata jobb, lönerna och antalet arbetsställen. I städer finns redan de tekniker och serviceföretag som en anläggning behöver, medan anläggningar på landsbygden är mer beroende av inflygande personal och av varor och tjänster utifrån.

<figure class="dcpost-sketch">
  <img
    src="{{ '/assets/img/blog/datacenter-jobs-rural-urban.png' | relative_url }}"
    alt="Två skisser av samma datacenter. Överst: på landsbygden, där ett flygplan släpper ner en tekniker och lådor med fallskärm medan en älg tittar förvånat på. Nederst: i en stad, med flerfamiljshus, en butik, en buss, pendlande tekniker och en serviceverkstad i närheten."
  >
</figure>

## Och byggboomen då?

En del lokalpolitiker sätter sitt hopp till byggfasen och räknar med en våg av lokala uppdrag och tjänster. Datacenter är enorma byggen och kräver stora byggstyrkor medan de uppförs. Ändå överskattas de lokala nyttorna lätt (och en tillfällig inströmning av resande eller utländska entreprenörer kan vara direkt störande på en liten ort), och få av byggarbetarna betalar inkomstskatt i kommunen.

[Studien från University of Montana](https://bber.umt.edu/pubs/econ/Data%20Center%20Economic%20Impact.pdf#page=12) visar detta för ett datacenter på 1 000 MW som byggs i två etapper under fyra år. I genomsnitt arbetar omkring 490 personer per år på bygget. Byggandet överlappar delvis den första driftperioden och upphör när anläggningen är färdig. Av varje 100 dollar som läggs på utrustning och byggnation lämnar 91 dollar delstaten: 70 dollar går till IT-hårdvara och 21 dollar till utrustning för kraft, kylning och säkerhet som tillverkas på annat håll. Bara 9 dollar stannar lokalt, i form av markarbeten och byggnation.

</div>

{% include blog/datacenter-jobs/fig3-construction.html %}

<div data-lang="en" markdown="1">

## Comparing jobs per terawatt-hour across industries

Finally, let's look at how many jobs data centers offer per terawatt-hour (TWh) of electricity they use, compared with other electricity-intensive Swedish industries. Local and national decision-makers have to weigh grid capacity and electricity prices against other industries looking to expand or invest.

The estimates below are based on public data and my own calculations. SSAB Oxelösund is currently converting from blast furnaces to an electric arc furnace. Here I assume it keeps its current workforce of around 2,400 people while using 1.3–1.4 TWh of electricity per year.

</div>

<div data-lang="sv" markdown="1">

## Jobb per terawattimme i olika industrier

Till sist jämför vi antalet jobb per terawattimme (TWh) el i datacenter med andra elintensiva svenska industrier. Lokala och nationella beslutsfattare måste väga nätkapacitet och elpriser mot andra industrier som vill växa eller investera.

Uppskattningarna nedan bygger på offentliga uppgifter och mina egna beräkningar. SSAB Oxelösund ställer just nu om från masugnar till en ljusbågsugn. Här antar jag att verket behåller sin nuvarande arbetsstyrka på omkring 2 400 personer och använder 1,3–1,4 TWh el per år.

</div>

{% include blog/datacenter-jobs/fig4-industries.html %}

<div data-lang="en" markdown="1">

Holmen Braviken (a mechanical pulp and paper mill in Norrköping, 271 jobs/TWh) and Kubal Sundsvall (Sweden's primary aluminum smelter, 273 jobs/TWh) both employ roughly 2.7 to 5.4 times more workers per TWh than the planned EcoDataCenter Kvarnsveden in Borlänge (51–100 jobs/TWh). Interestingly, this data center is being built on the brownfield site of Stora Enso Kvarnsveden, a mechanical pulp mill that employed 375 workers per TWh before closing in 2021. SSAB Oxelösund, assuming it keeps its workforce after conversion, lands much higher at 1,714–1,846 jobs per TWh.

Note, however, that local decision-makers in Borlänge were not presented with a choice between a pulp mill and a data center. The mill closed years ago, and the site sat empty with few other takers before the data center came along. In Timrå outside Sundsvall, where Google plans a gigawatt-scale site, a similar dynamic played out. The Torsboda site was developed for a battery-material factory that, while electricity-intensive, was expected to employ thousands. When that manufacturer pulled out, Google stepped in, planning to use even more electricity while providing hundreds of jobs rather than thousands.

## Local gains and national costs

At gigawatt scale, a data center can bring a couple of hundred direct operating jobs (mostly through third-party contractors) after a few years of heavy construction. Per megawatt and per terawatt-hour, however, it employs far fewer people than other electricity-intensive industries, and in smaller municipalities much of both the workforce and the capital spending goes elsewhere.

That also plays out differently in Sweden than in the US. American counties often collect tens of millions of dollars a year in local property taxes on data center buildings and hardware (sometimes more than the entire local payroll, as in the Montana study). Swedish municipalities collect no local tax on corporate profits or server equipment, so their revenue depends almost entirely on income taxes from workers who live locally. Even so, when an old mill site or industrial park has sat empty for years, a few dozen or a couple of hundred jobs is still better than nothing for the municipality.

For the national electricity system, the alternative is not zero. Large continuous loads take up grid capacity that could go to other industries and push up electricity prices across wider bidding zones (an effect [Yue and Zeng (2026)](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6497238) also find in US utility districts). When jobs are used as the argument for allocating scarce grid capacity, the discussion should stick to direct operating jobs rather than consultancy multipliers or temporary construction peaks.

</div>

<div data-lang="sv" markdown="1">

Holmen Braviken (ett pappersbruk med mekanisk massa i Norrköping, 271 jobb/TWh) och Kubal Sundsvall (Sveriges enda smältverk för primäraluminium, 273 jobb/TWh) sysselsätter båda ungefär 2,7 till 5,4 gånger fler personer per TWh än det planerade EcoDataCenter Kvarnsveden i Borlänge (51–100 jobb/TWh). Intressant nog byggs datacentret på tomten efter Stora Enso Kvarnsveden, ett pappersbruk med mekanisk massa som sysselsatte 375 personer per TWh innan det stängde 2021. SSAB Oxelösund hamnar betydligt högre, på 1 714–1 846 jobb per TWh, om verket behåller sin arbetsstyrka efter omställningen.

Men beslutsfattarna i Borlänge stod aldrig inför valet mellan ett pappersbruk och ett datacenter. Bruket hade varit nedlagt i flera år, och få andra var intresserade av tomten innan datacentret dök upp. I Timrå utanför Sundsvall, där Google planerar en anläggning i gigawattskala, har det gått på liknande sätt. Industriområdet Torsboda togs fram för en fabrik för batterimaterial, som också skulle dra mycket el men väntades ge tusentals jobb. När tillverkaren drog sig ur klev Google in, med planer på att använda ännu mer el men ge hundratals jobb i stället för tusentals.

## Lokala vinster och nationella kostnader

I gigawattskala kan ett datacenter ge ett par hundra direkta driftjobb (mest via underleverantörer) efter några år av intensivt byggande. Per megawatt och per terawattimme sysselsätter det dock betydligt färre personer än andra elintensiva industrier, och i mindre kommuner hamnar mycket av både jobben och pengarna någon annanstans.

Dessutom ser det annorlunda ut i Sverige än i USA. Amerikanska countyn tar ofta in tiotals miljoner dollar per år i lokal fastighetsskatt på datacentrens byggnader och hårdvara, ibland mer än vad anläggningen betalar ut i löner till dem som bor i området, som i Montanastudien. Svenska kommuner tar inte ut någon skatt på företagsvinster eller serverutrustning, så deras intäkter från ett datacenter består nästan helt av den kommunala inkomstskatten. Men när en gammal brukstomt eller ett industriområde har stått tomt i flera år är några tiotal eller ett par hundra jobb ändå bättre än ingenting för kommunen.

För det nationella elsystemet finns det däremot andra användningar av elen. Datacenter drar el jämnt dygnet runt och tar nätkapacitet som annars kunde ha gått till andra industrier. De driver också upp elpriset i hela elområdet (en effekt som [Yue och Zeng (2026)](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6497238) också finner i amerikanska elbolags försörjningsområden). När jobben används som argument för att få en del av den knappa nätkapaciteten bör diskussionen utgå från de direkta driftjobben, inte från konsulternas multiplikatorer eller tillfälliga toppar under byggtiden.

</div>
