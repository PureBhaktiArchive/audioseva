# Separate the Final File from the Public File

The audio that went through processing is kept as-is, while public distribution
requires audio compressed to the archive's standards. Publication therefore stores
two files: the Final File in the `final` bucket, and the Public File in the
publication bucket. Even when the source file is already an MP3, the Public File is
still produced through the same transcode, so the two files are not guaranteed to be
identical.
