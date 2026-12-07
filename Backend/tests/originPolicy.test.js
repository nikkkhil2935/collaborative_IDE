import test from "node:test"
import assert from "node:assert/strict"
import { isSameOrigin } from "../originPolicy.js"
test("only matching HTTP(S) host origins pass",()=>{
  assert.equal(isSameOrigin("https://editor.example","editor.example"),true)
  assert.equal(isSameOrigin("http://localhost:3000","localhost:3000"),true)
  for(const origin of ["https://attacker.example","null","ftp://editor.example","https://editor.example/path","https://editor.example:444"])
    assert.equal(isSameOrigin(origin,"editor.example"),false)
})
