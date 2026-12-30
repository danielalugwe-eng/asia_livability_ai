# Notes for country analysts

Rules added after the pilot check (`docs/checks/pilot.md`). Read before writing.

1. **Approved needs two different producers.** The same World Bank value fetched twice, or a
   copy of it, is one producer. Otherwise mark the fact `draft`.
2. **One source recorded means `draft`.** The file holds one source link per fact. Mark a fact
   `approved` only if you also name the second producer in your report.
3. **Events after 2020 need two sources you opened**, independent of each other (the same wire
   story twice is one). Both must say it happened and cover every part of the sentence.
   A forecast or a schedule is not proof. If you cannot do this, leave the event out.
4. **Places come from UNESCO or official tourism and site pages**, not Wikipedia. If none will
   open, give fewer places.
5. **Use your own words.** No run of seven or more words from a source.
6. **Exchange rates:** cite the dated address
   (`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@YYYY-MM-DD/v1/currencies/usd.json`),
   mark `draft`, and compare with a second source. Store only a number a source states.
   The feed still quotes Syrian pounds in old units, about 100 times the new pound.
7. **Check every number and comparison against the data files**: indicator names (GDP is not
   income), pillar order, and how many countries the rank is out of.
8. **Stagger photo downloads.** Wikimedia Commons limits shared connections.
