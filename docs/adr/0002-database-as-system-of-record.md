# The database is the system of record, the spreadsheet is transient input

The Fidelity Check sheet is a live surface edited by many volunteers; its Fidelity
Check and Finalization columns — the dates among them — are protected and set by
authorized coordinators. The import, running hourly from 08:00 to 21:00, therefore
snapshots the sheet into the Realtime Database and accepts changes to ordinary
fields only when the protected date covering them is bumped — otherwise the change
is rejected (e.g. "Changed after finalization") and cannot reach the archive. Publication reads only the
database, never the sheet: for the automation the database is more convenient and
reliable to work with, while humans keep working in the sheet.

## Considered Options

- Publishing straight from the sheet — rejected: an accidental or unsanctioned
  edit would reach the site without a coordinator's sign-off.
