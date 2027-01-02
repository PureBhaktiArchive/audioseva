# Separate the Final File from the Public File

A file that passed Fidelity Check is in most cases an uncompressed recording, while
public distribution requires MP3. Publication therefore stores two files: the Final
File in the `final` bucket, and the Public File in the publication bucket. Even when
the source file is already an MP3, the Public File is still produced through the
same transcode, so the two files are not guaranteed to be identical.
