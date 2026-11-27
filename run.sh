#!/usr/bin/env bash
cd "$(dirname "$0")"
mkdir -p out
javac -d out src/Main.java || exit 1
java -cp out Main
