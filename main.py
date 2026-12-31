from fastapi import FastAPI
from pydantic import BaseModel
from core_engine import process_text
app=FastAPI()
class Req(BaseModel):
 text:str
@app.post('/process')
def process(req:Req):
 return {'reply':process_text(req.text)}
