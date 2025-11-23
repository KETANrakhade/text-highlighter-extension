#!/bin/bash
# Simple script to generate placeholder icons using ImageMagick if available
# Or use the create-icons.html file in a browser

if command -v convert &> /dev/null; then
    convert -size 16x16 xc:#4CAF50 -pointsize 10 -fill white -gravity center -annotate +0+0 "H" icon16.png
    convert -size 48x48 xc:#4CAF50 -pointsize 28 -fill white -gravity center -annotate +0+0 "H" icon48.png
    convert -size 128x128 xc:#4CAF50 -pointsize 72 -fill white -gravity center -annotate +0+0 "H" icon128.png
    echo "Icons generated successfully!"
else
    echo "ImageMagick not found. Please:"
    echo "1. Open create-icons.html in a browser"
    echo "2. Download the three icon files"
    echo "3. Save them in this directory"
fi
