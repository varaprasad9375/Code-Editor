import { ExecutionResult } from '../types/editor';

export async function runLuaInBrowser(
  code: string,
  stdin: string
): Promise<ExecutionResult> {
  const start = performance.now();

  try {
    const fengari = await import('fengari-web');
    const { lua, lauxlib, lualib, to_luastring, to_jsstring } = fengari;

    const L = lauxlib.luaL_newstate();
    lualib.luaL_openlibs(L);

    const stdoutParts: string[] = [];
    const stdinLines = stdin
      ? stdin.replace(/\r\n/g, '\n').split('\n')
      : [];
    let stdinIndex = 0;

    // Replace print() to capture stdout into array
    lua.lua_pushcfunction(L, (state: any) => {
      const argc = lua.lua_gettop(state);
      const items: string[] = [];
      for (let i = 1; i <= argc; i += 1) {
        const s = lauxlib.luaL_tolstring(state, i);
        items.push(s ? to_jsstring(s) : '');
        lua.lua_pop(state, 1);
      }
      stdoutParts.push(items.join('\t'));
      return 0;
    });
    lua.lua_setglobal(L, to_luastring('print'));

    // Replace io.write / io.read for clean sandboxed stdin/stdout
    lua.lua_getglobal(L, to_luastring('io'));
    if (lua.lua_istable(L, -1)) {
      lua.lua_pushcfunction(L, (state: any) => {
        const argc = lua.lua_gettop(state);
        let combined = '';
        for (let i = 1; i <= argc; i += 1) {
          const s = lauxlib.luaL_tolstring(state, i);
          combined += s ? to_jsstring(s) : '';
          lua.lua_pop(state, 1);
        }
        // Preserve partial lines by appending directly
        if (combined.endsWith('\n')) {
          stdoutParts.push(combined.slice(0, -1));
        } else {
          stdoutParts.push(combined);
        }
        return 0;
      });
      lua.lua_setfield(L, -2, to_luastring('write'));

      lua.lua_pushcfunction(L, (state: any) => {
        if (stdinIndex >= stdinLines.length) {
          lua.lua_pushnil(state);
        } else {
          lua.lua_pushstring(state, to_luastring(stdinLines[stdinIndex++]));
        }
        return 1;
      });
      lua.lua_setfield(L, -2, to_luastring('read'));
    }
    lua.lua_pop(L, 1);

    // Load Lua source
    const loadStatus = lauxlib.luaL_loadstring(L, to_luastring(code));
    if (loadStatus !== lua.LUA_OK) {
      const errRaw = lua.lua_tostring(L, -1);
      const errMsg = errRaw ? to_jsstring(errRaw) : 'Lua syntax error';
      lua.lua_pop(L, 1);
      return {
        status: 'compile-error',
        stdout: stdoutParts.join('\n'),
        stderr: '',
        compileOutput: errMsg,
        exitCode: 1,
        durationMs: Math.round(performance.now() - start),
        engine: 'Fengari Lua VM (Browser)',
        offlineCapable: true,
      };
    }

    const callStatus = lua.lua_pcall(L, 0, lua.LUA_MULTRET, 0);
    if (callStatus !== lua.LUA_OK) {
      const errRaw = lua.lua_tostring(L, -1);
      const errMsg = errRaw ? to_jsstring(errRaw) : 'Lua runtime error';
      lua.lua_pop(L, 1);
      return {
        status: 'runtime-error',
        stdout: stdoutParts.join('\n'),
        stderr: errMsg,
        compileOutput: '',
        exitCode: 1,
        durationMs: Math.round(performance.now() - start),
        engine: 'Fengari Lua VM (Browser)',
        offlineCapable: true,
      };
    }

    return {
      status: 'success',
      stdout: stdoutParts.join('\n'),
      stderr: '',
      compileOutput: '',
      exitCode: 0,
      durationMs: Math.round(performance.now() - start),
      engine: 'Fengari Lua VM (Browser)',
      offlineCapable: true,
    };
  } catch (error) {
    return {
      status: 'runtime-error',
      stdout: '',
      stderr: error instanceof Error ? error.message : 'Failed to initialize Lua VM.',
      compileOutput: '',
      exitCode: 1,
      durationMs: Math.round(performance.now() - start),
      engine: 'Fengari Lua VM (Browser)',
      offlineCapable: true,
    };
  }
}
