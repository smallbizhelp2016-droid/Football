import requests
import sys
import json
from datetime import datetime

class CeolTiRadioAPITester:
    def __init__(self, base_url="https://dj-station-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"

            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {}
            return None

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return None

    def test_admin_login(self):
        """Test admin authentication"""
        print("\n🔐 Testing Admin Authentication...")
        
        # Test valid login
        response_data = self.run_test(
            "Admin Login (Valid Credentials)",
            "POST",
            "auth/login",
            200,
            data={"username": "admin", "password": "admin123"}
        )
        
        if response_data and 'token' in response_data:
            self.token = response_data['token']
            return True
        
        # Test invalid login
        self.run_test(
            "Admin Login (Invalid Credentials)",
            "POST", 
            "auth/login",
            401,
            data={"username": "wrong", "password": "wrong"}
        )
        
        return False

    def test_dj_sets_crud(self):
        """Test DJ Sets CRUD operations"""
        print("\n🎵 Testing DJ Sets CRUD...")
        
        # Test get empty DJ sets
        self.run_test("Get DJ Sets (Empty)", "GET", "dj-sets", 200)
        
        # Test create DJ set (requires auth)
        dj_set_data = {
            "title": "Test DJ Set",
            "dj_name": "Test DJ",
            "description": "A test DJ set for API testing",
            "genre": "Electronic",
            "duration": "1:30:00",
            "artwork_url": "data:image/jpeg;base64,test",
            "audio_data": "data:audio/mp3;base64,test"
        }
        
        created_set = self.run_test(
            "Create DJ Set",
            "POST",
            "dj-sets",
            201,
            data=dj_set_data
        )
        
        if created_set and 'id' in created_set:
            set_id = created_set['id']
            
            # Test get specific DJ set
            self.run_test(
                "Get Specific DJ Set",
                "GET",
                f"dj-sets/{set_id}",
                200
            )
            
            # Test get all DJ sets (should have 1 now)
            all_sets = self.run_test("Get All DJ Sets", "GET", "dj-sets", 200)
            
            # Test delete DJ set
            self.run_test(
                "Delete DJ Set",
                "DELETE",
                f"dj-sets/{set_id}",
                200
            )
            
            return set_id
        
        return None

    def test_now_playing(self):
        """Test Now Playing functionality"""
        print("\n📻 Testing Now Playing...")
        
        # Test get now playing (empty initially)
        self.run_test("Get Now Playing (Empty)", "GET", "now-playing", 200)
        
        # Create a DJ set first
        dj_set_data = {
            "title": "Now Playing Test Set",
            "dj_name": "Live DJ",
            "description": "Currently playing set",
            "genre": "House",
            "duration": "2:00:00"
        }
        
        created_set = self.run_test(
            "Create DJ Set for Now Playing",
            "POST",
            "dj-sets",
            201,
            data=dj_set_data
        )
        
        if created_set and 'id' in created_set:
            set_id = created_set['id']
            
            # Test set now playing
            self.run_test(
                "Set Now Playing",
                "POST",
                f"now-playing?dj_set_id={set_id}",
                200
            )
            
            # Test get now playing (should have data now)
            now_playing = self.run_test("Get Now Playing (With Data)", "GET", "now-playing", 200)
            
            # Clean up
            self.run_test("Delete Test DJ Set", "DELETE", f"dj-sets/{set_id}", 200)
            
            return now_playing
        
        return None

    def test_chat_functionality(self):
        """Test Chat functionality"""
        print("\n💬 Testing Chat...")
        
        # Test get empty chat
        self.run_test("Get Chat Messages (Empty)", "GET", "chat", 200)
        
        # Test send message
        message_data = {
            "username": "TestUser",
            "message": "Hello from API test!"
        }
        
        sent_message = self.run_test(
            "Send Chat Message",
            "POST",
            "chat",
            201,
            data=message_data
        )
        
        # Test get messages (should have 1 now)
        messages = self.run_test("Get Chat Messages (With Data)", "GET", "chat", 200)
        
        return messages

    def test_events_crud(self):
        """Test Events CRUD operations"""
        print("\n📅 Testing Events CRUD...")
        
        # Test get empty events
        self.run_test("Get Events (Empty)", "GET", "events", 200)
        
        # Test create event (requires auth)
        event_data = {
            "title": "Test Event",
            "description": "A test event for API testing",
            "date": "2024-12-31",
            "time": "8:00 PM - 2:00 AM",
            "location": "Test Venue",
            "price": "€15",
            "is_popular": True
        }
        
        created_event = self.run_test(
            "Create Event",
            "POST",
            "events",
            201,
            data=event_data
        )
        
        if created_event and 'id' in created_event:
            event_id = created_event['id']
            
            # Test get all events (should have 1 now)
            self.run_test("Get All Events", "GET", "events", 200)
            
            # Test delete event
            self.run_test(
                "Delete Event",
                "DELETE",
                f"events/{event_id}",
                200
            )
            
            return event_id
        
        return None

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        print("\n🔒 Testing Unauthorized Access...")
        
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        # Test unauthorized DJ set creation
        self.run_test(
            "Create DJ Set (Unauthorized)",
            "POST",
            "dj-sets",
            401,
            data={"title": "Unauthorized Test"}
        )
        
        # Test unauthorized event creation
        self.run_test(
            "Create Event (Unauthorized)",
            "POST",
            "events",
            401,
            data={"title": "Unauthorized Event"}
        )
        
        # Restore token
        self.token = original_token

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Ceol Tí Radio API Tests...")
        print(f"Testing against: {self.base_url}")
        
        # Test authentication first
        if not self.test_admin_login():
            print("❌ Authentication failed - stopping tests")
            return False
        
        # Test all endpoints
        self.test_dj_sets_crud()
        self.test_now_playing()
        self.test_chat_functionality()
        self.test_events_crud()
        self.test_unauthorized_access()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    tester = CeolTiRadioAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())