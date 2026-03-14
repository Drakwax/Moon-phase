import requests
import sys
import json
from datetime import datetime

class LunarCalendarAPITester:
    def __init__(self, base_url="https://moon-phases-player.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else self.api_url
        headers = {'Content-Type': 'application/json'}
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, params=params, timeout=10)
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout")
            self.failed_tests.append({"test": name, "error": "timeout"})
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({"test": name, "error": str(e)})
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test(
            "API Root", 
            "GET", 
            "", 
            200
        )

    def test_get_all_verses(self):
        """Test getting all bible verses"""
        success, response = self.run_test(
            "Get All Bible Verses",
            "GET",
            "verses",
            200
        )
        
        if success:
            if isinstance(response, list):
                print(f"   Found {len(response)} verses")
                
                # Check if we have all expected phases
                expected_phases = [
                    'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 
                    'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent', 'Eclipse'
                ]
                
                found_phases = [verse.get('phase') for verse in response]
                missing_phases = set(expected_phases) - set(found_phases)
                
                if missing_phases:
                    print(f"   ⚠️  Missing phases: {missing_phases}")
                else:
                    print(f"   ✅ All 9 lunar phases present")
                    
                # Validate verse structure
                for verse in response[:2]:  # Check first two verses
                    required_fields = ['phase', 'verse', 'reference']
                    for field in required_fields:
                        if field not in verse:
                            print(f"   ⚠️  Missing field '{field}' in verse")
            else:
                print(f"   ⚠️  Expected list, got {type(response)}")
                
        return success

    def test_get_verse_by_phase(self):
        """Test getting a specific verse by phase"""
        test_phase = "Full Moon"
        success, response = self.run_test(
            f"Get Verse by Phase ({test_phase})",
            "GET",
            f"verses/{test_phase}",
            200
        )
        
        if success and isinstance(response, dict):
            if response.get('phase') == test_phase:
                print(f"   ✅ Correct phase returned")
            else:
                print(f"   ⚠️  Wrong phase: expected '{test_phase}', got '{response.get('phase')}'")
        
        return success

    def test_get_nonexistent_verse(self):
        """Test getting a verse for non-existent phase"""
        return self.run_test(
            "Get Non-existent Verse",
            "GET",
            "verses/NonExistent",
            200  # Server returns 200 with default message
        )

    def test_save_audio_metadata(self):
        """Test saving audio metadata"""
        filename = f"test_audio_{datetime.now().strftime('%Y%m%d_%H%M%S')}.mp3"
        success, response = self.run_test(
            "Save Audio Metadata",
            "POST",
            "audio-metadata",
            200,
            params={"filename": filename}
        )
        
        if success and isinstance(response, dict):
            if 'id' in response and 'success' in response:
                print(f"   ✅ Metadata saved with ID: {response['id']}")
            else:
                print(f"   ⚠️  Missing expected fields in response")
                
        return success

    def test_api_cors_headers(self):
        """Test CORS headers are present"""
        try:
            response = requests.options(f"{self.api_url}/verses")
            cors_headers = [
                'Access-Control-Allow-Origin',
                'Access-Control-Allow-Methods',
                'Access-Control-Allow-Headers'
            ]
            
            missing_cors = []
            for header in cors_headers:
                if header not in response.headers:
                    missing_cors.append(header)
            
            if missing_cors:
                print(f"❌ Missing CORS headers: {missing_cors}")
                self.failed_tests.append({"test": "CORS Headers", "missing": missing_cors})
                return False
            else:
                print("✅ CORS headers present")
                self.tests_passed += 1
                return True
                
        except Exception as e:
            print(f"❌ CORS test failed: {str(e)}")
            self.failed_tests.append({"test": "CORS Headers", "error": str(e)})
            return False
        finally:
            self.tests_run += 1

def main():
    print("🚀 Starting Lunar Calendar API Testing...")
    print(f"📍 Testing API at: https://moon-phases-player.preview.emergentagent.com/api")
    print("=" * 60)
    
    tester = LunarCalendarAPITester()
    
    # Run all tests
    test_results = {
        "API Root": tester.test_root_endpoint(),
        "Get All Verses": tester.test_get_all_verses(),
        "Get Verse by Phase": tester.test_get_verse_by_phase(),
        "Get Non-existent Verse": tester.test_get_nonexistent_verse(),
        "Save Audio Metadata": tester.test_save_audio_metadata(),
        "CORS Headers": tester.test_api_cors_headers()
    }
    
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    print(f"Total tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.failed_tests:
        print("\n❌ FAILED TESTS:")
        for failure in tester.failed_tests:
            print(f"   - {failure.get('test', 'Unknown')}: {failure}")
    
    print("\n🔍 INDIVIDUAL TEST RESULTS:")
    for test_name, passed in test_results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"   {test_name}: {status}")
    
    # Exit with proper code
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())