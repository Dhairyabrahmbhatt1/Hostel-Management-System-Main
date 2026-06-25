import requests

base = "http://127.0.0.1:5000/api"

# Login as warden
r = requests.post(f"{base}/auth/login", json={"username":"warden1","password":"warden123"})
print("Login:", r.status_code, r.text[:200])
if r.ok:
    token = r.json().get("token")
    headers = {"Authorization": f"Bearer {token}"}
    
    # Test summary
    r2 = requests.get(f"{base}/attendance/summary", headers=headers)
    print("Summary:", r2.status_code, r2.text[:400])
    
    # Test students
    r3 = requests.get(f"{base}/attendance/students", headers=headers)
    print("Students:", r3.status_code, r3.text[:400])
