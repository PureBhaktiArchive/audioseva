# AudioSeva

AudioSeva is the volunteer-driven production pipeline for the lecture archive. A raw
recording is first reviewed through Content Reporting and Sound Quality Reporting;
at Track Editing it is cut into tasks, each receiving its Task ID, and the tasks
then pass through mandatory Sound Engineering to Fidelity Check and Finalization;
Transcription runs as a separate stream. This repository covers production and its
integration with the public archive: the archive itself is a separate system, and
publication is the integration point.

Sound Engineering usually follows Track Editing, but in some cases it is performed
on the Source Files before that stage.

## Language

**Task ID**:
The identifier of a sound file task, assigned at the Track Editing stage and
carried unchanged through Sound Engineering, Fidelity Check, and publication.
It is also the base name of the track-edited file.
_Avoid_: file ID, task number

**Source File**:
A raw recording a task's file is made from; a task may have several.

**Fidelity Check**:
The verification that a task's file faithfully represents its **Source File**s and
that its **Content Details** are correct, performed in the Fidelity Check sheet
by an authorized checker; recorded with the date and the checker's initials.
_Avoid_: quality check

**Ready For Archive**:
The flag whose setting is the **Finalization** of a task; clearing it withdraws
the **Finalization**.

**Finalization**:
The coordinator's sign-off that a task's **Content Details** are settled and it may
be published — performed by marking the task **Ready For Archive** and recorded by
the protected Finalization Date column.
_Avoid_: approval

**Content Details**:
The descriptive attributes of the eventual **Audio Record** — title, topics,
date, location, category, languages, and related fields. They are filled in
during production, verified at **Fidelity Check**, and locked by **Finalization**.

**Replacement**:
The act of superseding one task with another, recorded against the old task's
**Task ID**. When both are published, it links the two **Archive ID**s in the
archive: the old record redirects to the new one.
_Avoid_: substitution, duplicate

**Publication**:
The process that turns finalized tasks into the public archive: it assigns
**Archive ID**s, stores the **Final File**, produces the **Public File**, and
writes the **Audio Record**s into the archive's CMS.

**Audio Record**:
The final product of the pipeline: a lecture's record in the archive's CMS. It is
_active_ when publicly available, _inactive_ when withdrawn, and a _redirect_
when it points to the record published under its **Replacement**.

**Archive ID**:
The permanent public identifier of a published record in the archive, assigned
at first **Publication** and preserved across republications.
_Avoid_: file ID, record ID

**Final File**:
The preservation copy of the file that passed **Fidelity Check**, kept as-is —
typically a lossless (FLAC) recording.

**Public File**:
The distribution copy of a published record: always an MP3 transcoded with the
fixed archive settings and named by **Archive ID**.
_Avoid_: final file
