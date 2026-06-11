#!/bin/bash
echo "Restoring package-lock.json..."
git restore package-lock.json

echo "Pulling latest changes..."
git pull

echo "Installing dependencies..."
npm install --legacy-peer-deps --force

# echo "Building Slydepay..."
# npm run build-slydepay

echo "Building staging..."
npm run build-staging

# Backup existing 'live' directory if it exists
if [ -d "live" ]; then
  echo "Backing up 'live' directory to 'live-bak'..."
  rm -rf live-bak
  mv live live-bak
else
  echo "'live' directory does not exist, skipping backup."
fi

# Remove 'live' if it still exists (after backup)
if [ -d "live" ]; then
  echo "Removing existing 'live' directory..."
  rm -rf live
else
  echo "No 'live' directory to remove."
fi

# Move new build to 'live'
echo "Deploying new build to 'live'..."
mv dist live

echo "Deployment complete!"