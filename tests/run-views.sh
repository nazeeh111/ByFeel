#!/bin/sh
# On macOS, run from the project folder. No user browser profile is accessed.
set -eu
mkdir -p work/ui
clang -fobjc-arc -Wno-deprecated-declarations -framework Cocoa -framework WebKit tests/engine.m -o work/engine
work/engine "$@"
