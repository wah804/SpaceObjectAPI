#!/bin/bash

# Port of the running server
PORT=${PORT:-3000}
BASE_URL="http://localhost:$PORT/api"

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0;0m' # No Color
BLUE='\033[0;34m'

echo -e "${BLUE}=== Starting SpaceObjectLib API CRUD Verification Tests ===${NC}\n"

# Helper to verify response code
assert_status() {
  local actual=$1
  local expected=$2
  local test_name=$3
  if [ "$actual" -eq "$expected" ]; then
    echo -e "${GREEN}[PASS] ${test_name} (Status: ${actual})${NC}"
  else
    echo -e "${RED}[FAIL] ${test_name} (Expected: ${expected}, Got: ${actual})${NC}"
    exit 1
  fi
}

# --- 1. Galaxies CRUD ---

# A. List Galaxies
echo "Testing: GET /galaxies..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/galaxies.json "$BASE_URL/galaxies")
STATUS=$RESP
assert_status "$STATUS" 200 "GET /galaxies"

# B. Create Galaxy
echo "Testing: POST /galaxies..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/new_galaxy.json -X POST \
  -H "Content-Type: application/json" \
  -d '{"name": "Pinwheel Galaxy", "type": "Spiral", "distanceLightYears": 20870000}' \
  "$BASE_URL/galaxies")
STATUS=$RESP
assert_status "$STATUS" 201 "POST /galaxies (Create Pinwheel)"
GALAXY_ID=$(node -e "console.log($(cat /tmp/new_galaxy.json).id)")

# C. Update Galaxy
echo "Testing: PUT /galaxies/:id..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/updated_galaxy.json -X PUT \
  -H "Content-Type: application/json" \
  -d '{"name": "Pinwheel Galaxy Renamed", "type": "Spiral", "distanceLightYears": 21000000}' \
  "$BASE_URL/galaxies/$GALAXY_ID")
STATUS=$RESP
assert_status "$STATUS" 200 "PUT /galaxies/$GALAXY_ID (Update Galaxy)"

# D. Get Galaxy by ID
echo "Testing: GET /galaxies/:id..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/galaxy_by_id.json "$BASE_URL/galaxies/$GALAXY_ID")
STATUS=$RESP
assert_status "$STATUS" 200 "GET /galaxies/$GALAXY_ID (Fetch Galaxy)"


# --- 2. Stars CRUD ---

# A. Create Star
echo "Testing: POST /stars..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/new_star.json -X POST \
  -H "Content-Type: application/json" \
  -d '{"name": "Pinwheel Star Alpha", "spectralType": "F5V", "luminosity": 2.5, "galaxyId": '$GALAXY_ID'}' \
  "$BASE_URL/stars")
STATUS=$RESP
assert_status "$STATUS" 201 "POST /stars (Create Star in Pinwheel)"
STAR_ID=$(node -e "console.log($(cat /tmp/new_star.json).id)")

# B. Get Star by ID
echo "Testing: GET /stars/:id..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/star_by_id.json "$BASE_URL/stars/$STAR_ID")
STATUS=$RESP
assert_status "$STATUS" 200 "GET /stars/$STAR_ID (Fetch Star)"


# --- 3. Planets CRUD ---

# A. Create Planet
echo "Testing: POST /planets..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/new_planet.json -X POST \
  -H "Content-Type: application/json" \
  -d '{"name": "Pinwheel Planet One", "type": "Super-Earth", "mass": 4.2}' \
  "$BASE_URL/planets")
STATUS=$RESP
assert_status "$STATUS" 201 "POST /planets (Create Planet)"
PLANET_ID=$(node -e "console.log($(cat /tmp/new_planet.json).id)")


# --- 4. Star-Planet Association (Many-to-Many Join Table) ---

# A. Link Planet to Star
echo "Testing: POST /stars/:starId/planets/:planetId (Link Star and Planet)..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/link.json -X POST "$BASE_URL/stars/$STAR_ID/planets/$PLANET_ID")
STATUS=$RESP
assert_status "$STATUS" 200 "POST /stars/$STAR_ID/planets/$PLANET_ID (Link Planet to Star)"

# B. Verify Association in GET Star response
echo "Testing: GET /stars/:id with associated planet..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/star_with_planet.json "$BASE_URL/stars/$STAR_ID")
STATUS=$RESP
assert_status "$STATUS" 200 "GET /stars/$STAR_ID"
PLANET_COUNT=$(node -e "console.log($(cat /tmp/star_with_planet.json).planets.length)")
if [ "$PLANET_COUNT" -eq 1 ]; then
  echo -e "${GREEN}[PASS] Planet association verified in Star details.${NC}"
else
  echo -e "${RED}[FAIL] Star planet count was $PLANET_COUNT (Expected: 1)${NC}"
  exit 1
fi

# C. Disassociate Planet from Star
echo "Testing: DELETE /stars/:starId/planets/:planetId (Unlink)..."
RESP=$(curl -s -w "%{http_code}" -o /tmp/unlink.json -X DELETE "$BASE_URL/stars/$STAR_ID/planets/$PLANET_ID")
STATUS=$RESP
assert_status "$STATUS" 200 "DELETE /stars/$STAR_ID/planets/$PLANET_ID (Unlink Planet from Star)"

# D. Verify Disassociation
RESP=$(curl -s -o /tmp/star_unlinked.json "$BASE_URL/stars/$STAR_ID")
PLANET_COUNT_UNLINKED=$(node -e "console.log($(cat /tmp/star_unlinked.json).planets.length)")
if [ "$PLANET_COUNT_UNLINKED" -eq 0 ]; then
  echo -e "${GREEN}[PASS] Planet disassociation verified successfully.${NC}"
else
  echo -e "${RED}[FAIL] Star planet count was $PLANET_COUNT_UNLINKED (Expected: 0)${NC}"
  exit 1
fi


# --- 5. Clean Up Deletions ---

# A. Delete Star
echo "Testing: DELETE /stars/:id..."
RESP=$(curl -s -w "%{http_code}" -o /dev/null -X DELETE "$BASE_URL/stars/$STAR_ID")
STATUS=$RESP
assert_status "$STATUS" 204 "DELETE /stars/$STAR_ID"

# B. Delete Planet
echo "Testing: DELETE /planets/:id..."
RESP=$(curl -s -w "%{http_code}" -o /dev/null -X DELETE "$BASE_URL/planets/$PLANET_ID")
STATUS=$RESP
assert_status "$STATUS" 204 "DELETE /planets/$PLANET_ID"

# C. Delete Galaxy
echo "Testing: DELETE /galaxies/:id..."
RESP=$(curl -s -w "%{http_code}" -o /dev/null -X DELETE "$BASE_URL/galaxies/$GALAXY_ID")
STATUS=$RESP
assert_status "$STATUS" 204 "DELETE /galaxies/$GALAXY_ID"

echo -e "\n${GREEN}=== All CRUD Verification Tests Completed Successfully! ===${NC}"
