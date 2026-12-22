import { ProgrammingLanguageId } from '../types/editor';

export const STARTER_TEMPLATES: Record<ProgrammingLanguageId, string> = {
  c: `#include <stdio.h>

int main(void) {
    printf("Hello from CodeStudio (C)!\\n");
    return 0;
}
`,

  cpp: `#include <iostream>
#include <string>

int main() {
    std::string name = "CodeStudio";
    std::cout << "Hello from " << name << " (C++)!" << std::endl;
    return 0;
}
`,

  java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from CodeStudio (Java)!");
    }
}
`,

  python: `def greet(name: str) -> str:
    return f"Hello from {name} (Python)!"

if __name__ == "__main__":
    print(greet("CodeStudio"))
    squares = [n * n for n in range(1, 6)]
    print("Squares:", squares)
`,

  csharp: `using System;

class Program {
    static void Main() {
        Console.WriteLine("Hello from CodeStudio (C#)!");
    }
}
`,

  javascript: `const greeting = "Hello from CodeStudio (JavaScript)!";
console.log(greeting);

const numbers = [1, 2, 3, 4, 5];
const doubled = numbers.map((n) => n * 2);
console.log("Doubled:", doubled.join(", "));
`,

  typescript: `interface Project {
  name: string;
  language: string;
  ready: boolean;
}

const project: Project = {
  name: "CodeStudio",
  language: "TypeScript",
  ready: true,
};

console.log(\`Hello from \${project.name} (\${project.language})!\`);
console.log("Ready:", project.ready);
`,

  go: `package main

import "fmt"

func main() {
    fmt.Println("Hello from CodeStudio (Go)!")
}
`,

  rust: `fn main() {
    println!("Hello from CodeStudio (Rust)!");
}
`,

  kotlin: `fun main() {
    println("Hello from CodeStudio (Kotlin)!")
}
`,

  swift: `let platform = "CodeStudio"
print("Hello from \\(platform) (Swift)!")
`,

  ruby: `def greet(name)
  "Hello from #{name} (Ruby)!"
end

puts greet("CodeStudio")
`,

  php: `<?php
$platform = "CodeStudio";
echo "Hello from {$platform} (PHP)!\\n";
?>
`,

  dart: `void main() {
  print('Hello from CodeStudio (Dart)!');
}
`,

  scala: `object Main {
  def main(args: Array[String]): Unit = {
    println("Hello from CodeStudio (Scala)!")
  }
}
`,

  perl: `use strict;
use warnings;

print "Hello from CodeStudio (Perl)!\\n";
`,

  r: `message <- "Hello from CodeStudio (R)!"
print(message)

nums <- c(2, 4, 6, 8, 10)
cat("Mean:", mean(nums), "\\n")
`,

  julia: `function greet(name::String)
    return "Hello from \$(name) (Julia)!"
end

println(greet("CodeStudio"))
`,

  objc: `#import <Foundation/Foundation.h>

int main(int argc, const char * argv[]) {
    @autoreleasepool {
        NSLog(@"Hello from CodeStudio (Objective-C)!");
    }
    return 0;
}
`,

  lua: `local function greet(name)
  return "Hello from " .. name .. " (Lua)!"
end

print(greet("CodeStudio"))

local total = 0
for i = 1, 5 do
  total = total + i
end
print("Sum 1..5 =", total)
`,
};
