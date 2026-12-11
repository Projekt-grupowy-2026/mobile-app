const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = 'CMAKE_OBJECT_PATH_MAX';

/**
 * Na Windowsie ścieżki plików pośrednich buildu C++ przekraczają 260 znaków
 * i build kończy się błędem „Filename longer than 260 characters”.
 * Ta opcja każe CMake skracać je do skrótu MD5.
 */
module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes(MARKER)) {
      const patched = mod.modResults.contents.replace(
        /defaultConfig\s*\{/,
        `$&
        externalNativeBuild {
            cmake {
                arguments "-D${MARKER}=250"
            }
        }`,
      );
      if (patched === mod.modResults.contents) {
        throw new Error('with-short-object-paths: nie znaleziono defaultConfig w build.gradle');
      }
      mod.modResults.contents = patched;
    }
    return mod;
  });
