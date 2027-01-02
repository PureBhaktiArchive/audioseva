# Separate the Final File from the Public File

A file that passed Fidelity Check is in most cases an uncompressed recording
(typically FLAC), while public distribution requires MP3. Publication therefore
stores two files: the `final` bucket keeps the fidelity-checked file as-is for
preservation, and the publication bucket stores an MP3 transcoded with the fixed
archive settings. Even when the source file is already an MP3, the public file is
still produced through the same transcode, so the two files are not guaranteed to
be identical.
