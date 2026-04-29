#!/usr/bin/env node

/**
 * Script to find components using usePermissions incorrectly
 * 
 * This script scans the codebase for:
 * 1. usePermissions() calls without context parameter
 * 2. Components that need to be updated to pass userRole
 * 
 * Usage:
 *   node scripts/find-permission-issues.js
 */

const fs = require('fs');
const path = require('path');

const CLIENT_SRC = path.join(__dirname, '..', 'client', 'src');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
};

function findFiles(dir, pattern, results = []) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      // Skip node_modules and other irrelevant directories
      if (!['node_modules', 'dist', 'build', '.git'].includes(file)) {
        findFiles(filePath, pattern, results);
      }
    } else if (pattern.test(file)) {
      results.push(filePath);
    }
  }
  
  return results;
}

function analyzeFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const issues = [];
  
  // Pattern 1: usePermissions() without parameter
  const usePermissionsNoParamRegex = /usePermissions\(\s*\)/g;
  
  // Pattern 2: usePermissions with parameter (good)
  const usePermissionsWithParamRegex = /usePermissions\([^)]+\)/g;
  
  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    
    // Check for usePermissions() without parameter
    if (usePermissionsNoParamRegex.test(line)) {
      // Make sure it's not a comment
      if (!line.trim().startsWith('//') && !line.trim().startsWith('*')) {
        issues.push({
          type: 'missing-context',
          line: lineNumber,
          content: line.trim(),
          severity: 'error',
        });
      }
    }
  });
  
  // Check if file uses usePermissions at all
  const usesPermissions = /usePermissions/.test(content);
  
  // Check if file has userRole in data
  const hasUserRole = /userRole/.test(content);
  
  if (usesPermissions && !hasUserRole) {
    issues.push({
      type: 'missing-userrole',
      line: 0,
      content: 'File uses usePermissions but does not reference userRole from API',
      severity: 'warning',
    });
  }
  
  return issues;
}

function printIssue(filePath, issue) {
  const relativePath = path.relative(process.cwd(), filePath);
  const color = issue.severity === 'error' ? colors.red : colors.yellow;
  const icon = issue.severity === 'error' ? '❌' : '⚠️';
  
  console.log(`${color}${icon} ${relativePath}:${issue.line}${colors.reset}`);
  console.log(`   ${issue.content}`);
  
  if (issue.type === 'missing-context') {
    console.log(`   ${colors.blue}Fix: Pass contextRole parameter${colors.reset}`);
    console.log(`   ${colors.green}const permissions = usePermissions(entity?.userRole);${colors.reset}`);
  } else if (issue.type === 'missing-userrole') {
    console.log(`   ${colors.blue}Fix: Ensure API response includes userRole${colors.reset}`);
    console.log(`   ${colors.green}const { data } = useQuery(...); // data should have userRole${colors.reset}`);
  }
  
  console.log('');
}

function main() {
  console.log(`${colors.magenta}🔍 Scanning for permission issues...${colors.reset}\n`);
  
  // Find all TypeScript/JavaScript files in client/src
  const files = findFiles(CLIENT_SRC, /\.(tsx?|jsx?)$/);
  
  let totalIssues = 0;
  let filesWithIssues = 0;
  
  files.forEach(filePath => {
    const issues = analyzeFile(filePath);
    
    if (issues.length > 0) {
      filesWithIssues++;
      totalIssues += issues.length;
      
      issues.forEach(issue => {
        printIssue(filePath, issue);
      });
    }
  });
  
  // Summary
  console.log(`${colors.magenta}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`);
  console.log(`${colors.blue}📊 Summary${colors.reset}`);
  console.log(`   Files scanned: ${files.length}`);
  console.log(`   Files with issues: ${filesWithIssues}`);
  console.log(`   Total issues: ${totalIssues}`);
  
  if (totalIssues === 0) {
    console.log(`\n${colors.green}✅ No permission issues found!${colors.reset}`);
  } else {
    console.log(`\n${colors.yellow}⚠️  Please fix the issues above${colors.reset}`);
    console.log(`${colors.blue}📚 See SECURITY_FIX.md for migration guide${colors.reset}`);
  }
  
  console.log('');
}

main();
