# Should finalization require Topics Ready?

Status: open

## Question

The row validation in `functions/src/FidelityCheck/FC.functions.ts` contains:

```ts
if (typeof (row['Topics Ready'] || false) !== 'boolean')
  return 'Topics Ready must be ticked';
```

`Topics Ready` is coerced with `row[key] = row[key] || false` earlier in the same
run, so for genuine checkbox values (a boolean or empty) the condition never
fires; it could only trigger on a truthy non-boolean value. Since #860 replaced
the old "Fidelity Checked without topics" column with this check, finalization
does not actually require Topics Ready to be ticked.

To be clarified with the customer:

- If finalization should require topics — the check becomes
  `if (row['Topics Ready'] !== true)`.
- If not — the dead branch should be removed.

## Comments

- 2027-01-02: discovered during the domain documentation effort (GLOSSARY.md,
  docs/adr/0001–0002). The team cannot answer the original intent; parked until
  the customer clarifies.
