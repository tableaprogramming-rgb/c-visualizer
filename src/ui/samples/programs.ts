export interface SampleProgram {
  name: string
  description: string
  code: string
}

export const samplePrograms: SampleProgram[] = [
  {
    name: 'Hello World',
    description: 'Classic first program - print a greeting',
    code: `void main() {
  printf("Hello, World!\\n");
}`,
  },
  {
    name: 'Simple Arithmetic',
    description: 'Calculate and display basic arithmetic operations',
    code: `void main() {
  int a = 10;
  int b = 3;
  printf("a + b = %d\\n", a + b);
  printf("a - b = %d\\n", a - b);
  printf("a * b = %d\\n", a * b);
  printf("a / b = %d\\n", a / b);
  printf("a %% b = %d\\n", a % b);
}`,
  },
  {
    name: 'Factorial (Recursive)',
    description: 'Calculate factorial using recursion - demonstrates function calls and return values',
    code: `int factorial(int n) {
  if (n <= 1) {
    return 1;
  }
  return n * factorial(n - 1);
}

void main() {
  int num = 5;
  int result = factorial(num);
  printf("Factorial of %d is %d\\n", num, result);
}`,
  },
  {
    name: 'Array Sum',
    description: 'Sum array elements using a loop - demonstrates arrays and loops',
    code: `void main() {
  int numbers[5] = {10, 20, 30, 40, 50};
  int sum = 0;
  int i = 0;

  for (i = 0; i < 5; i++) {
    sum = sum + numbers[i];
  }

  printf("Sum: %d\\n", sum);
  printf("Average: %d\\n", sum / 5);
}`,
  },
  {
    name: 'Grade Classifier',
    description: 'Classify a score into a letter grade - demonstrates if/else-if chains',
    code: `void main() {
  int score = 87;

  if (score >= 90) {
    printf("Grade: A\\n");
  } else if (score >= 80) {
    printf("Grade: B\\n");
  } else if (score >= 70) {
    printf("Grade: C\\n");
  } else if (score >= 60) {
    printf("Grade: D\\n");
  } else {
    printf("Grade: F\\n");
  }

  printf("Score: %d\\n", score);
}`,
  },
  {
    name: 'Menu System',
    description: 'Simple menu using switch statement - demonstrates switch/case with fall-through',
    code: `void main() {
  int choice = 2;

  printf("Menu:\\n");
  printf("1. Start\\n");
  printf("2. Continue\\n");
  printf("3. Exit\\n");
  printf("\\nYou selected: %d\\n", choice);

  switch (choice) {
    case 1:
      printf("Starting new game...\\n");
      break;
    case 2:
      printf("Resuming game...\\n");
      break;
    case 3:
      printf("Exiting...\\n");
      break;
    default:
      printf("Invalid choice\\n");
      break;
  }
}`,
  },
  {
    name: 'Temperature Converter',
    description: 'Convert Fahrenheit to Celsius and Kelvin - demonstrates basic calculations',
    code: `void main() {
  int fahrenheit = 98;
  int celsius = (fahrenheit - 32) * 5 / 9;
  int kelvin = celsius + 273;

  printf("Temperature Conversion\\n");
  printf("Fahrenheit: %d\\n", fahrenheit);
  printf("Celsius: %d\\n", celsius);
  printf("Kelvin: %d\\n", kelvin);
}`,
  },
]
