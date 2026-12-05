# Test if Flask itself works AT ALL on Python 3.14
from flask import Flask

app = Flask(__name__)

@app.route("/")
def index():
    return "hello"

with app.test_client() as c:
    resp = c.get("/")
    print("Status:", resp.status_code)
    print("Data:", resp.data)
    
    resp2 = c.get("/search?q=hp")
    print("Status:", resp2.status_code)
    print("Data:", resp2.data)
