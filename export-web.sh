#!/bin/bash

# FTP Credentials
FTP_HOST="123.123.123.123"
FTP_USER="username"
FTP_PASS='password'
REMOTE_DIR="/testapp"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting web export process...${NC}"

# Check if ncftpput is installed
if ! command -v ncftpput &> /dev/null; then
    echo -e "${RED}ncftpput is not installed. Installing...${NC}"
    sudo apt-get update && sudo apt-get install -y ncftp
fi

# Run Expo web export
npx expo export --platform web --clear

if [ $? -ne 0 ]; then
    echo -e "${RED}Export failed!${NC}"
    exit 1
fi

# backup current source code
echo -e "${GREEN}Backing up current source code...${NC}"

# Create backup directory with timestamp
BACKUP_DIR="backups/webrtcTestApp_$(date '+%Y%m%d_%H%M%S')"
mkdir -p "$BACKUP_DIR"

# Use rsync to copy files with exclusions
rsync -av --progress ./ "$BACKUP_DIR/" \
    --exclude 'assets' \
    --exclude 'node_modules' \
    --exclude 'backups' \
    --exclude '.git'

echo -e "${GREEN}Backup completed to $BACKUP_DIR${NC}"

#echo -e "${GREEN}Export completed. Modifying paths in index.html...${NC}"

# # Modify paths in index.html
# if [ -f "dist/index.html" ]; then
#     # Use sed to modify the paths
#     # For macOS, use: sed -i '' 's...
#     # For Linux, use: sed -i 's...
#     sed -i 's|"/favicon.ico"|"/beta/favicon.ico"|g' dist/index.html
#     sed -i 's|"/_expo/|"/beta/_expo/|g' dist/index.html
#     echo -e "${GREEN}Successfully modified index.html${NC}"
# else
#     echo -e "${RED}dist/index.html not found!${NC}"
#     exit 1
# fi

echo -e "${GREEN}Uploading to FTP...${NC}"

# Create /testapp directory if it doesn't exist and clean it
echo -e "${GREEN}Creating/cleaning testapp directory...${NC}"
ncftp -u "$FTP_USER" -p "$FTP_PASS" "$FTP_HOST" <<EOF
mkdir -p /testapp
rm -fr /testapp/*
quit
EOF

# Upload the entire dist directory to /testapp
echo -e "${GREEN}Uploading dist directory to /testapp...${NC}"
ncftpput -u "$FTP_USER" -p "$FTP_PASS" -R "$FTP_HOST" "$REMOTE_DIR" dist/*

echo -e "${GREEN}Upload complete!${NC}"
